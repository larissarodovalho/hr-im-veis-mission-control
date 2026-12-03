ALTER TABLE public.lead_atribuicoes DROP CONSTRAINT lead_atribuicoes_motivo_check;
ALTER TABLE public.lead_atribuicoes ADD CONSTRAINT lead_atribuicoes_motivo_check
  CHECK (motivo = ANY (ARRAY['rodizio'::text, 'transferencia'::text, 'conta'::text]));

CREATE OR REPLACE FUNCTION public.leads_registrar_atribuicao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_motivo text := coalesce(nullif(current_setting('app.lead_atribuicao_motivo', true), ''), 'transferencia');
BEGIN
  IF NEW.corretor_id IS NOT DISTINCT FROM OLD.corretor_id THEN
    RETURN NEW;
  END IF;
  IF OLD.corretor_id IS NOT NULL AND auth.role() = 'authenticated'
     AND NOT (public.has_role(v_uid, 'admin'::public.app_role) OR public.has_role(v_uid, 'gestor'::public.app_role)) THEN
    RAISE SQLSTATE '42501' USING MESSAGE = 'Somente administradores e gestores podem transferir o lead para outro corretor.';
  END IF;
  INSERT INTO public.lead_atribuicoes (lead_id, corretor_anterior_id, corretor_novo_id, atribuido_por, motivo)
  VALUES (NEW.id, OLD.corretor_id, NEW.corretor_id, v_uid, CASE WHEN v_motivo IN ('rodizio', 'conta') THEN v_motivo ELSE 'transferencia' END);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.chatwoot_receber_conversa(p_conversation_id bigint, p_contact_id bigint, p_telefone text, p_nome text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_chave text := public.telefone_chave(p_telefone);
  v_digitos text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_lead public.leads%ROWTYPE;
  v_corretor uuid;
  v_agente bigint;
  v_ordem integer;
  v_ultimo uuid;
  v_ultima_ordem integer;
  v_criado boolean := false;
  v_rodizio boolean := false;
  v_reaberto boolean := false;
  v_motivo text := 'lead';  -- de onde veio o corretor: lead | conta | rodizio
BEGIN
  IF p_conversation_id IS NULL THEN
    RAISE EXCEPTION 'conversation_id obrigatório';
  END IF;

  -- Uma conversa por vez: evita lead duplicado e dois leads no mesmo corretor por engano
  PERFORM pg_advisory_xact_lock(hashtext('chatwoot_rodizio'));

  -- Evento repetido: a conversa já está ligada a um lead
  SELECT * INTO v_lead FROM public.leads WHERE chatwoot_conversation_id = p_conversation_id LIMIT 1;
  IF FOUND THEN
    SELECT p.chatwoot_agent_id INTO v_agente FROM public.profiles p
      WHERE p.user_id = v_lead.corretor_id AND p.ativo;
    RETURN jsonb_build_object(
      'lead_id', v_lead.id, 'corretor_id', v_lead.corretor_id, 'chatwoot_agent_id', v_agente,
      'criado', false, 'rodizio', false, 'ja_processado', true, 'reaberto', false,
      'etapa', v_lead.etapa_funil, 'motivo', 'lead',
      'atribuir', v_lead.chatwoot_atribuicao_pendente AND v_agente IS NOT NULL);
  END IF;

  -- Só reaproveita lead ainda aberto: lead que já virou Conta fica oculto na tela de Leads,
  -- então um novo contato pelo WhatsApp gera um lead novo.
  IF v_chave IS NOT NULL THEN
    SELECT l.* INTO v_lead FROM public.leads l
      WHERE l.telefone_normalizado = v_chave
        AND NOT EXISTS (SELECT 1 FROM public.contas c WHERE c.lead_id_origem = l.id)
      ORDER BY (l.corretor_id IS NOT NULL) DESC, l.created_at DESC
      LIMIT 1;
  END IF;

  IF v_lead.id IS NOT NULL AND v_lead.corretor_id IS NOT NULL THEN
    -- Lead já tem corretor: mantém, sem passar pelo rodízio
    v_corretor := v_lead.corretor_id;
    SELECT p.chatwoot_agent_id INTO v_agente FROM public.profiles p
      WHERE p.user_id = v_corretor AND p.ativo;
  ELSE
    -- Cliente que já é Conta ativa: vai para o corretor responsável pela conta
    IF v_chave IS NOT NULL THEN
      SELECT p.user_id, p.chatwoot_agent_id INTO v_corretor, v_agente
      FROM public.contas c
      JOIN public.profiles p ON p.user_id = c.responsavel_id AND p.ativo
      WHERE public.telefone_chave(c.telefone) = v_chave
        AND NOT coalesce(c.desclassificada, false)
        AND c.etapa_funil NOT IN ('contato_cancelado', 'perdido')
      ORDER BY c.updated_at DESC
      LIMIT 1;
    END IF;

    IF v_corretor IS NOT NULL THEN
      v_motivo := 'conta';
    ELSE
      -- Próximo corretor ativo da fila
      SELECT e.ultimo_corretor_id, e.ultima_ordem INTO v_ultimo, v_ultima_ordem
        FROM public.chatwoot_rodizio_estado e WHERE e.id = 1 FOR UPDATE;

      WITH fila AS (
        SELECT p.user_id, p.chatwoot_agent_id, p.ordem_rodizio,
               row_number() OVER (ORDER BY p.ordem_rodizio NULLS LAST, p.nome, p.user_id) AS pos
        FROM public.profiles p
        WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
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
  END IF;

  IF v_lead.id IS NULL THEN
    INSERT INTO public.leads (nome, telefone, origem, status, etapa_funil, corretor_id,
                              chatwoot_conversation_id, chatwoot_contact_id, chatwoot_atribuicao_pendente)
    VALUES (
      coalesce(nullif(btrim(p_nome), ''), 'WhatsApp ' || coalesce(nullif(v_digitos, ''), p_conversation_id::text)),
      CASE WHEN v_digitos <> '' THEN '+' || v_digitos END,
      'whatsapp', 'Novo', 'Novo Lead', v_corretor, p_conversation_id, p_contact_id, v_agente IS NOT NULL)
    RETURNING * INTO v_lead;
    v_criado := true;
    IF v_corretor IS NOT NULL THEN
      INSERT INTO public.lead_atribuicoes (lead_id, corretor_anterior_id, corretor_novo_id, atribuido_por, motivo)
      VALUES (v_lead.id, NULL, v_corretor, NULL, v_motivo);
    END IF;
  ELSE
    -- Lead aberto reaproveitado: volta para "Novo Lead" se estava sem corretor ou perdido
    v_reaberto := v_motivo <> 'lead' OR v_lead.etapa_funil = 'Perdido';
    IF v_motivo <> 'lead' THEN
      PERFORM set_config('app.lead_atribuicao_motivo', v_motivo, true);
    END IF;
    UPDATE public.leads SET
      corretor_id = coalesce(corretor_id, v_corretor),
      chatwoot_conversation_id = p_conversation_id,
      chatwoot_contact_id = coalesce(p_contact_id, chatwoot_contact_id),
      chatwoot_atribuicao_pendente = v_agente IS NOT NULL,
      etapa_funil = CASE WHEN v_reaberto THEN 'Novo Lead' ELSE etapa_funil END,
      ultima_interacao = now()
    WHERE id = v_lead.id
    RETURNING * INTO v_lead;
    PERFORM set_config('app.lead_atribuicao_motivo', '', true);
  END IF;

  RETURN jsonb_build_object(
    'lead_id', v_lead.id, 'corretor_id', v_corretor, 'chatwoot_agent_id', v_agente,
    'criado', v_criado, 'rodizio', v_rodizio, 'ja_processado', false, 'reaberto', v_reaberto,
    'etapa', v_lead.etapa_funil, 'motivo', v_motivo,
    'atribuir', v_agente IS NOT NULL);
END;
$function$;