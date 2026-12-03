-- 1) Chave de telefone: só dígitos, com 55 e sem o nono dígito (a Meta entrega o número sem o 9)
CREATE OR REPLACE FUNCTION public.telefone_chave(p text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN d ~ '^55\d{2}9\d{8}$' THEN '55' || substr(d, 3, 2) || substr(d, 6)
    WHEN d ~ '^55\d{10}$' THEN d
    WHEN d ~ '^\d{2}9\d{8}$' THEN '55' || substr(d, 1, 2) || substr(d, 4)
    WHEN d ~ '^\d{10}$' THEN '55' || d
    ELSE NULLIF(d, '')
  END
  FROM (SELECT regexp_replace(coalesce(p, ''), '\D', '', 'g') AS d) s
$$;
REVOKE EXECUTE ON FUNCTION public.telefone_chave(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.telefone_chave(text) TO authenticated, service_role;

-- 2) Corretores: agente do Chatwoot e rodízio
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS chatwoot_agent_id bigint,
  ADD COLUMN IF NOT EXISTS participa_rodizio boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ordem_rodizio integer;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_chatwoot_agent_id_key
  ON public.profiles (chatwoot_agent_id) WHERE chatwoot_agent_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.chatwoot_profile_rodizio_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    IF (TG_OP = 'INSERT' AND (NEW.chatwoot_agent_id IS NOT NULL OR NEW.participa_rodizio OR NEW.ordem_rodizio IS NOT NULL))
       OR (TG_OP = 'UPDATE' AND (
            NEW.chatwoot_agent_id IS DISTINCT FROM OLD.chatwoot_agent_id
         OR NEW.participa_rodizio IS DISTINCT FROM OLD.participa_rodizio
         OR NEW.ordem_rodizio IS DISTINCT FROM OLD.ordem_rodizio)) THEN
      RAISE SQLSTATE '42501' USING MESSAGE = 'Somente administradores podem configurar o rodízio do WhatsApp.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.chatwoot_profile_rodizio_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER chatwoot_profile_rodizio_guard
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.chatwoot_profile_rodizio_guard();

UPDATE public.profiles SET chatwoot_agent_id = 289010, participa_rodizio = true, ordem_rodizio = 1
  WHERE lower(email) = 'douglas@gruporodovalho.com.br';
UPDATE public.profiles SET chatwoot_agent_id = 288479, participa_rodizio = true, ordem_rodizio = 2
  WHERE lower(email) = 'jorge@gruporodovalho.com.br';
UPDATE public.profiles SET chatwoot_agent_id = 288468, participa_rodizio = false
  WHERE lower(email) = 'larissa@gruporodovalho.com.br';

-- 3) Leads: vínculo com a conversa e telefone normalizado
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS chatwoot_conversation_id bigint,
  ADD COLUMN IF NOT EXISTS chatwoot_contact_id bigint,
  ADD COLUMN IF NOT EXISTS chatwoot_atribuicao_pendente boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS telefone_normalizado text;

ALTER TABLE public.leads DISABLE TRIGGER trg_leads_updated;
UPDATE public.leads SET telefone_normalizado = public.telefone_chave(telefone) WHERE telefone IS NOT NULL;
ALTER TABLE public.leads ENABLE TRIGGER trg_leads_updated;

CREATE UNIQUE INDEX IF NOT EXISTS leads_chatwoot_conversation_id_key
  ON public.leads (chatwoot_conversation_id) WHERE chatwoot_conversation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS leads_telefone_normalizado_idx
  ON public.leads (telefone_normalizado) WHERE telefone_normalizado IS NOT NULL;

CREATE OR REPLACE FUNCTION public.leads_set_telefone_normalizado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.telefone_normalizado := public.telefone_chave(NEW.telefone);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.leads_set_telefone_normalizado() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER leads_set_telefone_normalizado
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_set_telefone_normalizado();

-- 4) Estado do rodízio
CREATE TABLE public.chatwoot_rodizio_estado (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ultimo_corretor_id uuid,
  ultima_ordem integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chatwoot_rodizio_estado TO authenticated;
GRANT ALL ON public.chatwoot_rodizio_estado TO service_role;
ALTER TABLE public.chatwoot_rodizio_estado ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active users only" ON public.chatwoot_rodizio_estado AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.crm_user_is_active())) WITH CHECK ((SELECT public.crm_user_is_active()));
CREATE POLICY "Admin gestor veem estado do rodizio" ON public.chatwoot_rodizio_estado FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'gestor'::public.app_role));
INSERT INTO public.chatwoot_rodizio_estado (id) VALUES (1);

-- 5) Histórico de atribuições
CREATE TABLE public.lead_atribuicoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  corretor_anterior_id uuid,
  corretor_novo_id uuid,
  atribuido_por uuid,
  motivo text NOT NULL CHECK (motivo IN ('rodizio', 'transferencia')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_atribuicoes_lead_id_idx ON public.lead_atribuicoes (lead_id, created_at DESC);
CREATE INDEX lead_atribuicoes_corretor_novo_idx ON public.lead_atribuicoes (corretor_novo_id);
GRANT SELECT ON public.lead_atribuicoes TO authenticated;
GRANT ALL ON public.lead_atribuicoes TO service_role;
ALTER TABLE public.lead_atribuicoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active users only" ON public.lead_atribuicoes AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.crm_user_is_active())) WITH CHECK ((SELECT public.crm_user_is_active()));
CREATE POLICY "Admin gestor marketing veem atribuicoes" ON public.lead_atribuicoes FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role)
      OR public.has_role(auth.uid(), 'gestor'::public.app_role)
      OR public.has_role(auth.uid(), 'marketing'::public.app_role));

-- 6) Toda troca de corretor é registrada; transferir exige admin/gestor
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
  VALUES (NEW.id, OLD.corretor_id, NEW.corretor_id, v_uid, CASE WHEN v_motivo = 'rodizio' THEN 'rodizio' ELSE 'transferencia' END);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.leads_registrar_atribuicao() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER leads_registrar_atribuicao
  AFTER UPDATE OF corretor_id ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_registrar_atribuicao();

-- 7) Entrada de conversa do Chatwoot: idempotente e com rodízio atômico
CREATE OR REPLACE FUNCTION public.chatwoot_receber_conversa(
  p_conversation_id bigint,
  p_contact_id bigint,
  p_telefone text,
  p_nome text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
      'criado', false, 'rodizio', false, 'ja_processado', true,
      'atribuir', v_lead.chatwoot_atribuicao_pendente AND v_agente IS NOT NULL);
  END IF;

  IF v_chave IS NOT NULL THEN
    SELECT * INTO v_lead FROM public.leads
      WHERE telefone_normalizado = v_chave
      ORDER BY (corretor_id IS NOT NULL) DESC, created_at DESC
      LIMIT 1;
  END IF;

  IF v_lead.id IS NOT NULL AND v_lead.corretor_id IS NOT NULL THEN
    -- Lead já tem corretor: mantém, sem passar pelo rodízio
    v_corretor := v_lead.corretor_id;
    SELECT p.chatwoot_agent_id INTO v_agente FROM public.profiles p
      WHERE p.user_id = v_corretor AND p.ativo;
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
      INSERT INTO public.chatwoot_rodizio_estado (id, ultimo_corretor_id, ultima_ordem, updated_at)
      VALUES (1, v_corretor, v_ordem, now())
      ON CONFLICT (id) DO UPDATE SET ultimo_corretor_id = EXCLUDED.ultimo_corretor_id,
        ultima_ordem = EXCLUDED.ultima_ordem, updated_at = now();
    END IF;
  END IF;

  IF v_lead.id IS NULL THEN
    INSERT INTO public.leads (nome, telefone, origem, corretor_id, chatwoot_conversation_id, chatwoot_contact_id, chatwoot_atribuicao_pendente)
    VALUES (
      coalesce(nullif(btrim(p_nome), ''), 'WhatsApp ' || coalesce(nullif(v_digitos, ''), p_conversation_id::text)),
      CASE WHEN v_digitos <> '' THEN '+' || v_digitos END,
      'whatsapp', v_corretor, p_conversation_id, p_contact_id, v_agente IS NOT NULL)
    RETURNING * INTO v_lead;
    v_criado := true;
    IF v_corretor IS NOT NULL THEN
      INSERT INTO public.lead_atribuicoes (lead_id, corretor_anterior_id, corretor_novo_id, atribuido_por, motivo)
      VALUES (v_lead.id, NULL, v_corretor, NULL, 'rodizio');
    END IF;
  ELSE
    IF v_rodizio THEN
      PERFORM set_config('app.lead_atribuicao_motivo', 'rodizio', true);
    END IF;
    UPDATE public.leads SET
      corretor_id = coalesce(corretor_id, v_corretor),
      chatwoot_conversation_id = p_conversation_id,
      chatwoot_contact_id = coalesce(p_contact_id, chatwoot_contact_id),
      chatwoot_atribuicao_pendente = v_agente IS NOT NULL
    WHERE id = v_lead.id;
    PERFORM set_config('app.lead_atribuicao_motivo', '', true);
  END IF;

  RETURN jsonb_build_object(
    'lead_id', v_lead.id, 'corretor_id', v_corretor, 'chatwoot_agent_id', v_agente,
    'criado', v_criado, 'rodizio', v_rodizio, 'ja_processado', false,
    'atribuir', v_agente IS NOT NULL);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.chatwoot_receber_conversa(bigint, bigint, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chatwoot_receber_conversa(bigint, bigint, text, text) TO service_role;