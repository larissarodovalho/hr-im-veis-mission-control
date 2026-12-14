CREATE TABLE public.fila_rodizio_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  ativa boolean NOT NULL DEFAULT true,
  quantidade_dia integer NOT NULL DEFAULT 5 CHECK (quantidade_dia BETWEEN 1 AND 100),
  por_corretor boolean NOT NULL DEFAULT false,
  dias_semana integer[] NOT NULL DEFAULT '{1,2,3,4,5}'::integer[],
  ultimo_corretor_id uuid,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.fila_rodizio_config IS 'Configuração única da liberação diária de clientes de listas para o rodízio de corretores.';
COMMENT ON COLUMN public.fila_rodizio_config.dias_semana IS 'Dias em que há liberação: 1 = segunda ... 7 = domingo (fuso America/Cuiaba).';

CREATE TABLE public.fila_rodizio_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conta_id uuid NOT NULL UNIQUE REFERENCES public.contas(id) ON DELETE CASCADE,
  lista text NOT NULL,
  posicao bigint GENERATED ALWAYS AS IDENTITY,
  liberado_em timestamptz,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  corretor_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.fila_rodizio_itens IS 'Clientes de listas importadas aguardando (ou já liberados para) o atendimento pelo rodízio de corretores.';
CREATE INDEX fila_rodizio_itens_fila_idx ON public.fila_rodizio_itens (posicao) WHERE liberado_em IS NULL;
CREATE INDEX fila_rodizio_itens_liberado_idx ON public.fila_rodizio_itens (liberado_em DESC) WHERE liberado_em IS NOT NULL;
CREATE INDEX fila_rodizio_itens_lead_idx ON public.fila_rodizio_itens (lead_id) WHERE lead_id IS NOT NULL;

GRANT SELECT ON public.fila_rodizio_config TO authenticated;
GRANT UPDATE (ativa, quantidade_dia, por_corretor, dias_semana, updated_by, updated_at) ON public.fila_rodizio_config TO authenticated;
GRANT ALL ON public.fila_rodizio_config TO service_role;
GRANT SELECT, DELETE ON public.fila_rodizio_itens TO authenticated;
GRANT ALL ON public.fila_rodizio_itens TO service_role;

ALTER TABLE public.fila_rodizio_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fila_rodizio_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users only" ON public.fila_rodizio_config AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.crm_user_is_active())) WITH CHECK ((SELECT public.crm_user_is_active()));
CREATE POLICY "Admin gestor veem config da fila" ON public.fila_rodizio_config FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'::public.app_role)));
CREATE POLICY "Admin gestor alteram config da fila" ON public.fila_rodizio_config FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'::public.app_role)));

CREATE POLICY "Active users only" ON public.fila_rodizio_itens AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.crm_user_is_active())) WITH CHECK ((SELECT public.crm_user_is_active()));
CREATE POLICY "Admin gestor veem a fila" ON public.fila_rodizio_itens FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'::public.app_role)));
CREATE POLICY "Admin gestor retiram da fila quem aguarda" ON public.fila_rodizio_itens FOR DELETE TO authenticated
  USING (liberado_em IS NULL AND ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'gestor'::public.app_role))));

INSERT INTO public.fila_rodizio_config (id) VALUES (true);

-- Importa a lista: cadastra cada cliente em Contas e coloca na fila, na ordem da planilha.
CREATE FUNCTION public.fila_rodizio_importar(p_lista text, p_clientes jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_lista text := nullif(btrim(left(p_lista, 80)), '');
  r record;
  v_nome text;
  v_tel text;
  v_chave text;
  v_email text;
  v_doc text;
  v_tels text[];
  v_emails text[];
  v_docs text[];
  v_conta uuid;
  v_importadas integer := 0;
  v_invalidas integer := 0;
  v_total_dup integer := 0;
  v_dup text[] := ARRAY[]::text[];
BEGIN
  IF v_uid IS NULL OR NOT (public.has_role(v_uid, 'admin'::public.app_role) OR public.has_role(v_uid, 'gestor'::public.app_role)) THEN
    RAISE SQLSTATE '42501' USING MESSAGE = 'Somente administradores e gestores podem importar listas para o rodízio.';
  END IF;
  IF v_lista IS NULL THEN
    RAISE EXCEPTION 'Informe o nome da lista.';
  END IF;
  IF p_clientes IS NULL OR jsonb_typeof(p_clientes) <> 'array' OR jsonb_array_length(p_clientes) = 0 THEN
    RAISE EXCEPTION 'A lista está vazia.';
  END IF;
  IF jsonb_array_length(p_clientes) > 5000 THEN
    RAISE EXCEPTION 'Importe no máximo 5.000 clientes por vez.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('fila_rodizio'));

  SELECT coalesce(array_agg(DISTINCT k) FILTER (WHERE length(k) >= 10), ARRAY[]::text[])
    INTO v_tels FROM (SELECT public.telefone_chave(c.telefone) AS k FROM public.contas c) s;
  SELECT coalesce(array_agg(DISTINCT lower(btrim(c.email))) FILTER (WHERE nullif(btrim(c.email), '') IS NOT NULL), ARRAY[]::text[])
    INTO v_emails FROM public.contas c;
  SELECT coalesce(array_agg(DISTINCT d) FILTER (WHERE d <> ''), ARRAY[]::text[])
    INTO v_docs FROM (SELECT regexp_replace(coalesce(c.documento, ''), '\D', '', 'g') AS d FROM public.contas c) s;

  FOR r IN SELECT e.value AS v FROM jsonb_array_elements(p_clientes) WITH ORDINALITY AS e(value, ord) ORDER BY e.ord LOOP
    v_nome := nullif(btrim(left(r.v->>'nome', 200)), '');
    v_tel := nullif(btrim(left(r.v->>'telefone', 40)), '');
    v_chave := public.telefone_chave(v_tel);
    IF v_chave IS NULL OR length(v_chave) < 10 THEN v_chave := NULL; END IF;
    v_email := nullif(lower(btrim(left(r.v->>'email', 200))), '');
    v_doc := nullif(regexp_replace(coalesce(r.v->>'documento', ''), '\D', '', 'g'), '');

    -- Sem nome ou sem nenhum contato o corretor não tem como atender
    IF v_nome IS NULL OR (v_chave IS NULL AND v_email IS NULL) THEN
      v_invalidas := v_invalidas + 1;
      CONTINUE;
    END IF;

    IF (v_chave IS NOT NULL AND v_chave = ANY (v_tels))
       OR (v_email IS NOT NULL AND v_email = ANY (v_emails))
       OR (v_doc IS NOT NULL AND v_doc = ANY (v_docs)) THEN
      v_total_dup := v_total_dup + 1;
      IF coalesce(array_length(v_dup, 1), 0) < 200 THEN v_dup := v_dup || v_nome; END IF;
      CONTINUE;
    END IF;

    INSERT INTO public.contas (nome, tipo, documento, email, telefone, endereco, observacoes, tags,
                               categoria, data_entrada_carteira, created_by, responsavel_id)
    VALUES (v_nome,
            CASE WHEN length(coalesce(v_doc, '')) > 11 THEN 'PJ' ELSE 'PF' END,
            nullif(btrim(left(r.v->>'documento', 40)), ''), v_email, v_tel,
            nullif(btrim(left(r.v->>'endereco', 300)), ''),
            nullif(btrim(left(r.v->>'observacoes', 2000)), ''),
            ARRAY['carteira', v_lista], 'carteira', now(), v_uid, v_uid)
    RETURNING id INTO v_conta;

    INSERT INTO public.fila_rodizio_itens (conta_id, lista, created_by) VALUES (v_conta, v_lista, v_uid);

    IF v_chave IS NOT NULL THEN v_tels := v_tels || v_chave; END IF;
    IF v_email IS NOT NULL THEN v_emails := v_emails || v_email; END IF;
    IF v_doc IS NOT NULL THEN v_docs := v_docs || v_doc; END IF;
    v_importadas := v_importadas + 1;
  END LOOP;

  RETURN jsonb_build_object('importadas', v_importadas, 'duplicadas', v_total_dup,
                            'nomes_duplicados', to_jsonb(v_dup), 'invalidas', v_invalidas);
END;
$function$;

-- Liberação do dia: próximos clientes da fila viram lead em "Novo Lead" com o próximo corretor do rodízio.
CREATE FUNCTION public.fila_rodizio_liberar(p_agora timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  cfg public.fila_rodizio_config%ROWTYPE;
  v_dia date := (p_agora AT TIME ZONE 'America/Cuiaba')::date;
  v_data text := to_char(p_agora AT TIME ZONE 'America/Cuiaba', 'DD/MM/YYYY HH24:MI');
  v_fila integer;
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

  -- Mesma fila do rodízio do WhatsApp: corretores ativos, participantes e com agente
  SELECT count(*) INTO v_fila
  FROM public.profiles p
  WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role);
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

    -- Corretor: quem já atende esse lead (corretor ativo); senão o próximo da fila
    v_corretor := NULL;
    IF v_lead.id IS NOT NULL AND v_lead.corretor_id IS NOT NULL THEN
      SELECT p.user_id INTO v_corretor FROM public.profiles p
        WHERE p.user_id = v_lead.corretor_id AND p.ativo
          AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role);
    END IF;
    IF v_corretor IS NULL THEN
      WITH fila AS (
        SELECT p.user_id, row_number() OVER (ORDER BY p.ordem_rodizio NULLS LAST, p.nome, p.user_id) AS pos
        FROM public.profiles p
        WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'corretor'::public.app_role)
      ), ult AS (
        SELECT coalesce((SELECT f.pos FROM fila f WHERE f.user_id = v_ultimo), 0) AS pos
      )
      SELECT f.user_id INTO v_corretor
      FROM fila f CROSS JOIN ult
      ORDER BY (f.pos > ult.pos) DESC, f.pos
      LIMIT 1;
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

REVOKE EXECUTE ON FUNCTION public.fila_rodizio_importar(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fila_rodizio_importar(text, jsonb) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.fila_rodizio_liberar(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fila_rodizio_liberar(timestamptz) TO service_role;