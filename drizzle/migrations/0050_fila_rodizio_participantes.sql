-- Pessoas que recebem clientes das listas importadas além da fila do WhatsApp
ALTER TABLE public.fila_rodizio_config
  ADD COLUMN participantes_extras uuid[] NOT NULL DEFAULT '{}';
COMMENT ON COLUMN public.fila_rodizio_config.participantes_extras IS
  'Usuários que recebem clientes das listas importadas sem entrar no rodízio do WhatsApp';
GRANT UPDATE (participantes_extras) ON public.fila_rodizio_config TO authenticated;

CREATE OR REPLACE FUNCTION public.fila_rodizio_liberar(p_agora timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  cfg public.fila_rodizio_config%ROWTYPE;
  v_dia date := (p_agora AT TIME ZONE 'America/Cuiaba')::date;
  v_data text := to_char(p_agora AT TIME ZONE 'America/Cuiaba', 'DD/MM/YYYY HH24:MI');
  v_ids uuid[];
  v_fila integer;
  v_pos integer;
  v_cota integer;
  v_hoje integer;
  v_ultimo uuid;
  v_corretor uuid;
  v_chave text;
  v_linha text;
  v_lead public.leads%ROWTYPE;
  v_liberados integer := 0;
  it record;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('fila_rodizio'));

  SELECT * INTO cfg FROM public.fila_rodizio_config WHERE id FOR UPDATE;
  IF NOT FOUND OR NOT cfg.ativa THEN
    RETURN jsonb_build_object('liberados', 0, 'motivo', 'pausada');
  END IF;
  IF NOT (extract(isodow FROM v_dia)::integer = ANY (cfg.dias_semana)) THEN
    RETURN jsonb_build_object('liberados', 0, 'motivo', 'sem_liberacao_neste_dia');
  END IF;

  -- Quem recebe: a fila do rodízio do WhatsApp (corretores ativos, participantes e com agente)
  -- e, depois dela, as pessoas ativas incluídas só para as listas
  SELECT coalesce(array_agg(f.user_id ORDER BY f.extra, f.ordem NULLS LAST, f.nome, f.user_id), '{}')
  INTO v_ids
  FROM (
    SELECT p.user_id, p.nome, p.ordem_rodizio AS ordem, false AS extra
    FROM public.profiles p
    WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role)
    UNION ALL
    SELECT p.user_id, p.nome, NULL::integer, true
    FROM public.profiles p
    WHERE p.ativo AND p.user_id = ANY (cfg.participantes_extras)
      AND NOT (p.participa_rodizio AND p.chatwoot_agent_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role))
  ) f;
  v_fila := coalesce(array_length(v_ids, 1), 0);
  IF v_fila = 0 THEN
    RETURN jsonb_build_object('liberados', 0, 'motivo', 'sem_corretor_no_rodizio');
  END IF;

  v_cota := cfg.quantidade_dia * CASE WHEN cfg.por_corretor THEN v_fila ELSE 1 END;
  SELECT count(*) INTO v_hoje FROM public.fila_rodizio_itens i
    WHERE i.liberado_em IS NOT NULL AND (i.liberado_em AT TIME ZONE 'America/Cuiaba')::date = v_dia;
  v_ultimo := cfg.ultimo_corretor_id;

  FOR it IN
    SELECT i.id, i.conta_id, i.lista, i.created_by, c.nome, c.telefone, c.email
    FROM public.fila_rodizio_itens i
    JOIN public.contas c ON c.id = i.conta_id
    WHERE i.liberado_em IS NULL
    ORDER BY i.posicao
    LIMIT greatest(v_cota - v_hoje, 0)
  LOOP
    v_chave := public.telefone_chave(it.telefone);
    IF v_chave IS NULL OR length(v_chave) < 10 THEN v_chave := NULL; END IF;
    v_linha := v_data || ' · Cliente da lista "' || it.lista || '" liberado para atendimento pelo rodízio';

    -- Lead que o cliente já tenha: reaproveita em vez de duplicar
    v_lead := NULL;
    SELECT l.* INTO v_lead FROM public.leads l
      WHERE l.conta_id = it.conta_id OR (v_chave IS NOT NULL AND l.telefone_normalizado = v_chave)
      ORDER BY (l.conta_id IS NOT DISTINCT FROM it.conta_id) DESC, l.created_at DESC
      LIMIT 1;

    -- Corretor: quem já atende esse lead (corretor ativo ou quem recebe as listas); senão o próximo da fila
    v_corretor := NULL;
    IF v_lead.id IS NOT NULL AND v_lead.corretor_id IS NOT NULL THEN
      SELECT p.user_id INTO v_corretor FROM public.profiles p
        WHERE p.user_id = v_lead.corretor_id AND p.ativo
          AND (p.user_id = ANY (v_ids)
            OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role));
    END IF;
    IF v_corretor IS NULL THEN
      v_pos := coalesce(array_position(v_ids, v_ultimo), 0);
      v_corretor := v_ids[(v_pos % v_fila) + 1];
      v_ultimo := v_corretor;
    END IF;

    IF v_lead.id IS NULL THEN
      INSERT INTO public.leads (nome, telefone, email, origem, status, etapa_funil, corretor_id, observacoes,
                                data_entrada, ultima_interacao, conta_id, reaberto_em, created_by)
      VALUES (it.nome, it.telefone, it.email, 'lista', 'Novo', 'Novo Lead', v_corretor, v_linha,
              p_agora, p_agora, it.conta_id, p_agora, it.created_by)
      RETURNING * INTO v_lead;
      INSERT INTO public.lead_atribuicoes (lead_id, corretor_anterior_id, corretor_novo_id, atribuido_por, motivo)
      VALUES (v_lead.id, NULL, v_corretor, NULL, 'rodizio');
    ELSE
      PERFORM set_config('app.lead_atribuicao_motivo', 'rodizio', true);
      UPDATE public.leads SET
        corretor_id = v_corretor,
        etapa_funil = 'Novo Lead',
        data_entrada = p_agora,
        reaberto_em = p_agora,
        conta_id = it.conta_id,
        observacoes = concat_ws(E'\n', nullif(btrim(observacoes), ''), v_linha),
        ultima_interacao = p_agora
      WHERE id = v_lead.id;
      PERFORM set_config('app.lead_atribuicao_motivo', '', true);
    END IF;

    -- A conta passa para o corretor que vai atender, para ele enxergar o cadastro e manter o cliente
    UPDATE public.contas SET responsavel_id = v_corretor
      WHERE id = it.conta_id AND responsavel_id IS DISTINCT FROM v_corretor;

    UPDATE public.fila_rodizio_itens SET liberado_em = p_agora, lead_id = v_lead.id, corretor_id = v_corretor
      WHERE id = it.id;
    v_liberados := v_liberados + 1;
  END LOOP;

  UPDATE public.fila_rodizio_config SET ultimo_corretor_id = v_ultimo WHERE id;

  RETURN jsonb_build_object('liberados', v_liberados, 'cota', v_cota, 'ja_liberados_hoje', v_hoje);
END;
$function$;
