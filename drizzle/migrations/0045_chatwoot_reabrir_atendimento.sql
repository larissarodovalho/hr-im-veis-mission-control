-- Cliente que chama de novo reinicia o atendimento: volta para "Novo Lead" com o histórico e mantém o responsável.
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS reaberto_em timestamptz,
  ADD COLUMN IF NOT EXISTS conta_id uuid REFERENCES public.contas(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.leads.reaberto_em IS 'Quando o lead que já é Conta voltou ao funil de Leads por novo contato; nulo = oculto no funil enquanto tiver conta';
COMMENT ON COLUMN public.leads.conta_id IS 'Conta do mesmo cliente encontrada quando ele voltou a chamar (inclui contas que nunca foram lead)';
CREATE INDEX IF NOT EXISTS leads_conta_id_idx ON public.leads (conta_id) WHERE conta_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.chatwoot_receber_conversa(p_conversation_id bigint, p_contact_id bigint, p_telefone text, p_nome text, p_origem text DEFAULT NULL, p_imovel text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_chave text := public.telefone_chave(p_telefone);
  v_digitos text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_lead public.leads%ROWTYPE;
  v_conta_id uuid;
  v_conta_lead uuid;
  v_conta_resp uuid;
  v_corretor uuid;
  v_agente bigint;
  v_ordem integer;
  v_ultimo uuid;
  v_ultima_ordem integer;
  v_criado boolean := false;
  v_rodizio boolean := false;
  v_reaberto boolean := false;
  v_mesma boolean := false;   -- a conversa já estava ligada a este lead
  v_trocou boolean := false;  -- o corretor do lead muda
  v_anotar boolean := false;
  v_motivo text := 'lead';    -- de onde veio o corretor: conta | lead | rodizio
  v_agora text := to_char(now() AT TIME ZONE 'America/Cuiaba', 'DD/MM/YYYY HH24:MI');
  -- Contato vindo do site: a mensagem traz a página de origem e, na página de um imóvel, o imóvel
  v_nota text := 'Contato pelo WhatsApp do site — ' || nullif(btrim(left(p_origem, 300)), '');
  v_linha text := v_agora || ' · ' || v_nota;
  v_reinicio text := v_agora || ' · Cliente chamou novamente pelo WhatsApp — atendimento reiniciado em Novo Lead';
  v_imovel text := nullif(btrim(left(p_imovel, 200)), '');
BEGIN
  IF p_conversation_id IS NULL THEN
    RAISE EXCEPTION 'conversation_id obrigatório';
  END IF;

  -- Uma conversa por vez: evita lead duplicado e dois leads no mesmo corretor por engano
  PERFORM pg_advisory_xact_lock(hashtext('chatwoot_rodizio'));

  -- 1) Lead do cliente: pela conversa; senão pelo telefone (aberto antes de convertido)
  SELECT * INTO v_lead FROM public.leads
    WHERE chatwoot_conversation_id = p_conversation_id
    ORDER BY created_at DESC LIMIT 1;
  v_mesma := FOUND;
  IF NOT v_mesma AND v_chave IS NOT NULL THEN
    SELECT l.* INTO v_lead FROM public.leads l
      WHERE l.telefone_normalizado = v_chave
      ORDER BY (NOT EXISTS (SELECT 1 FROM public.contas c WHERE c.lead_id_origem = l.id)) DESC,
               (l.corretor_id IS NOT NULL) DESC, l.created_at DESC
      LIMIT 1;
  END IF;

  -- 2) Conta do cliente: a que nasceu deste lead, a já vinculada ou a do mesmo telefone
  SELECT c.id, c.lead_id_origem, c.responsavel_id INTO v_conta_id, v_conta_lead, v_conta_resp
  FROM public.contas c
  WHERE (v_lead.id IS NOT NULL AND (c.lead_id_origem = v_lead.id OR c.id = v_lead.conta_id))
     OR (v_chave IS NOT NULL AND public.telefone_chave(c.telefone) = v_chave)
  ORDER BY (v_lead.id IS NOT NULL AND c.lead_id_origem IS NOT DISTINCT FROM v_lead.id) DESC,
           (v_lead.conta_id IS NOT NULL AND c.id = v_lead.conta_id) DESC,
           (NOT coalesce(c.desclassificada, false) AND coalesce(c.etapa_funil, '') NOT IN ('contato_cancelado', 'perdido')) DESC,
           c.updated_at DESC NULLS LAST
  LIMIT 1;

  -- Conta que nasceu de um lead: é esse lead que volta ao funil, sem criar outro cadastro
  IF v_lead.id IS NULL AND v_conta_lead IS NOT NULL THEN
    SELECT * INTO v_lead FROM public.leads WHERE id = v_conta_lead;
  END IF;

  -- 3) Corretor: responsável da conta, depois corretor do lead, depois rodízio
  IF v_conta_resp IS NOT NULL THEN
    SELECT p.user_id, p.chatwoot_agent_id INTO v_corretor, v_agente
      FROM public.profiles p WHERE p.user_id = v_conta_resp AND p.ativo;
    IF v_corretor IS NOT NULL THEN v_motivo := 'conta'; END IF;
  END IF;
  IF v_corretor IS NULL AND v_lead.corretor_id IS NOT NULL THEN
    SELECT p.user_id, p.chatwoot_agent_id INTO v_corretor, v_agente
      FROM public.profiles p WHERE p.user_id = v_lead.corretor_id AND p.ativo;
  END IF;
  IF v_corretor IS NULL THEN
    -- Próximo corretor ativo da fila
    SELECT e.ultimo_corretor_id, e.ultima_ordem INTO v_ultimo, v_ultima_ordem
      FROM public.chatwoot_rodizio_estado e WHERE e.id = 1 FOR UPDATE;

    WITH fila AS (
      SELECT p.user_id, p.chatwoot_agent_id, p.ordem_rodizio,
             row_number() OVER (ORDER BY p.ordem_rodizio NULLS LAST, p.nome, p.user_id) AS pos
      FROM public.profiles p
      WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role)
    ), ult AS (
      SELECT coalesce(
        (SELECT f.pos FROM fila f WHERE f.user_id = v_ultimo),
        (SELECT count(*) FROM fila f WHERE v_ultima_ordem IS NOT NULL AND f.ordem_rodizio <= v_ultima_ordem),
        0) AS pos
    )
    SELECT f.user_id, f.chatwoot_agent_id, f.ordem_rodizio INTO v_corretor, v_agente, v_ordem
    FROM fila f CROSS JOIN ult
    ORDER BY (f.pos > ult.pos) DESC, f.pos
    LIMIT 1;

    IF v_corretor IS NOT NULL THEN
      v_rodizio := true;
      v_motivo := 'rodizio';
      INSERT INTO public.chatwoot_rodizio_estado (id, ultimo_corretor_id, ultima_ordem, updated_at)
      VALUES (1, v_corretor, v_ordem, now())
      ON CONFLICT (id) DO UPDATE SET ultimo_corretor_id = EXCLUDED.ultimo_corretor_id,
        ultima_ordem = EXCLUDED.ultima_ordem, updated_at = now();
    END IF;
  END IF;

  IF v_lead.id IS NULL THEN
    -- Número novo, ou conta que nunca foi lead: cadastro novo em "Novo Lead"
    INSERT INTO public.leads (nome, telefone, origem, status, etapa_funil, corretor_id,
                              chatwoot_conversation_id, chatwoot_contact_id, chatwoot_atribuicao_pendente,
                              observacoes, imovel_interesse, ultima_interacao, conta_id, reaberto_em)
    VALUES (
      coalesce(nullif(btrim(p_nome), ''), 'WhatsApp ' || coalesce(nullif(v_digitos, ''), p_conversation_id::text)),
      CASE WHEN v_digitos <> '' THEN '+' || v_digitos END,
      'whatsapp', 'Novo', 'Novo Lead', v_corretor, p_conversation_id, p_contact_id, v_agente IS NOT NULL,
      v_linha, v_imovel, now(), v_conta_id, CASE WHEN v_conta_id IS NOT NULL THEN now() END)
    RETURNING * INTO v_lead;
    v_criado := true;
    IF v_corretor IS NOT NULL THEN
      INSERT INTO public.lead_atribuicoes (lead_id, corretor_anterior_id, corretor_novo_id, atribuido_por, motivo)
      VALUES (v_lead.id, NULL, v_corretor, NULL, v_motivo);
    END IF;
  ELSE
    -- Cliente já cadastrado: toda mensagem reinicia o atendimento em "Novo Lead"
    v_reaberto := v_lead.etapa_funil IS DISTINCT FROM 'Novo Lead'
                  OR (v_conta_id IS NOT NULL AND v_lead.reaberto_em IS NULL);
    v_trocou := v_corretor IS NOT NULL AND v_corretor IS DISTINCT FROM v_lead.corretor_id;
    -- O mesmo aviso do site repetido em até 10 minutos (o Chatwoot envia dois eventos por mensagem) não é anotado de novo
    v_anotar := v_nota IS NOT NULL AND NOT (
      right(coalesce(v_lead.observacoes, ''), length(v_nota)) = v_nota
      AND v_lead.ultima_interacao > now() - interval '10 minutes');

    -- Mensagens seguidas da mesma conversa, sem nada a mudar: não regrava o lead
    IF NOT (v_mesma AND NOT v_reaberto AND NOT v_trocou AND NOT v_anotar
            AND v_lead.conta_id IS NOT DISTINCT FROM coalesce(v_lead.conta_id, v_conta_id)
            AND v_lead.ultima_interacao > now() - interval '10 minutes') THEN
      IF v_trocou THEN
        PERFORM set_config('app.lead_atribuicao_motivo', v_motivo, true);
      END IF;
      UPDATE public.leads SET
        corretor_id = coalesce(v_corretor, corretor_id),
        chatwoot_conversation_id = p_conversation_id,
        chatwoot_contact_id = coalesce(p_contact_id, chatwoot_contact_id),
        chatwoot_atribuicao_pendente = CASE WHEN v_mesma AND NOT v_trocou THEN chatwoot_atribuicao_pendente ELSE v_agente IS NOT NULL END,
        etapa_funil = 'Novo Lead',
        data_entrada = CASE WHEN v_reaberto THEN now() ELSE data_entrada END,
        reaberto_em = CASE WHEN v_reaberto AND v_conta_id IS NOT NULL THEN now() ELSE reaberto_em END,
        conta_id = coalesce(conta_id, v_conta_id),
        observacoes = nullif(concat_ws(E'\n', nullif(btrim(observacoes), ''),
          CASE WHEN v_reaberto THEN v_reinicio END,
          CASE WHEN v_anotar THEN v_linha END), ''),
        imovel_interesse = coalesce(nullif(btrim(imovel_interesse), ''), v_imovel),
        ultima_interacao = now()
      WHERE id = v_lead.id
      RETURNING * INTO v_lead;
      PERFORM set_config('app.lead_atribuicao_motivo', '', true);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'lead_id', v_lead.id, 'corretor_id', v_lead.corretor_id, 'chatwoot_agent_id', v_agente,
    'criado', v_criado, 'rodizio', v_rodizio, 'ja_processado', v_mesma, 'reaberto', v_reaberto,
    'etapa', v_lead.etapa_funil, 'motivo', v_motivo,
    'atribuir', coalesce(v_lead.chatwoot_atribuicao_pendente, false) AND v_agente IS NOT NULL);
END;
$function$;

REVOKE ALL ON FUNCTION public.chatwoot_receber_conversa(bigint, bigint, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chatwoot_receber_conversa(bigint, bigint, text, text, text, text) TO service_role;