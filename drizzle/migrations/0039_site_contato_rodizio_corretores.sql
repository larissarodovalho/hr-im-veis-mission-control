ALTER TABLE public.leads ADD COLUMN site_submission_id uuid;
CREATE UNIQUE INDEX leads_site_submission_id_key ON public.leads(site_submission_id) WHERE site_submission_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.site_receber_contato(p_submission_id uuid, p_nome text, p_telefone text, p_email text DEFAULT NULL, p_mensagem text DEFAULT NULL, p_pagina text DEFAULT 'fale conosco')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE
  v_corretor uuid;
  v_ordem integer;
  v_ultimo uuid;
  v_ultima_ordem integer;
  v_lead uuid;
  v_chave text := public.telefone_chave(p_telefone);
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.crm_user_is_active() THEN
    RAISE SQLSTATE '42501' USING MESSAGE = 'Usuário desativado.';
  END IF;
  IF p_submission_id IS NULL OR length(btrim(coalesce(p_nome,''))) NOT BETWEEN 2 AND 100
    OR length(coalesce(p_telefone,'')) > 20
    OR length(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g')) NOT BETWEEN 10 AND 13
    OR length(coalesce(p_email,'')) > 160
    OR (nullif(btrim(p_email),'') IS NOT NULL AND btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    OR length(coalesce(p_mensagem,'')) > 1000
    OR length(btrim(coalesce(p_pagina,''))) NOT BETWEEN 1 AND 200 THEN
    RAISE SQLSTATE '22023' USING MESSAGE = 'Confira os dados do formulário.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('chatwoot_rodizio'));
  IF EXISTS (SELECT 1 FROM public.leads WHERE site_submission_id = p_submission_id) THEN RETURN; END IF;
  IF (SELECT count(*) FROM public.leads WHERE telefone_normalizado = v_chave AND site_submission_id IS NOT NULL AND created_at > now() - interval '10 minutes') >= 5 THEN
    RAISE SQLSTATE '22023' USING MESSAGE = 'Aguarde alguns minutos antes de enviar novamente.';
  END IF;

  SELECT e.ultimo_corretor_id,e.ultima_ordem INTO v_ultimo,v_ultima_ordem
    FROM public.chatwoot_rodizio_estado e WHERE e.id=1 FOR UPDATE;
  WITH fila AS (
    SELECT p.user_id,p.ordem_rodizio,
      row_number() OVER (ORDER BY p.ordem_rodizio NULLS LAST,p.nome,p.user_id) AS pos
    FROM public.profiles p
    WHERE p.ativo AND p.participa_rodizio AND p.chatwoot_agent_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=p.user_id AND r.role='corretor'::public.app_role)
  ), ult AS (
    SELECT coalesce((SELECT pos FROM fila WHERE user_id=v_ultimo),
      (SELECT count(*) FROM fila WHERE v_ultima_ordem IS NOT NULL AND ordem_rodizio<=v_ultima_ordem),0) AS pos
  )
  SELECT f.user_id,f.ordem_rodizio INTO v_corretor,v_ordem FROM fila f CROSS JOIN ult
    ORDER BY (f.pos>ult.pos) DESC,f.pos LIMIT 1;
  IF v_corretor IS NULL THEN
    RAISE SQLSTATE '22023' USING MESSAGE = 'Nenhum corretor disponível. Tente novamente em instantes.';
  END IF;

  INSERT INTO public.leads(nome,telefone,email,observacoes,origem,status,etapa_funil,tags,corretor_id,created_by,site_submission_id)
  VALUES (btrim(p_nome),btrim(p_telefone),nullif(btrim(p_email),''),
    concat(CASE WHEN nullif(btrim(p_mensagem),'') IS NOT NULL THEN btrim(p_mensagem)||E'\n\n' ELSE '' END,
      'Enviado pelo site (',btrim(p_pagina),').'),
    'Formulário Site','novo','Novo Lead',ARRAY['site'],v_corretor,auth.uid(),p_submission_id)
  RETURNING id INTO v_lead;
  INSERT INTO public.lead_atribuicoes(lead_id,corretor_anterior_id,corretor_novo_id,atribuido_por,motivo)
    VALUES(v_lead,NULL,v_corretor,auth.uid(),'rodizio');
  INSERT INTO public.chatwoot_rodizio_estado(id,ultimo_corretor_id,ultima_ordem,updated_at)
    VALUES(1,v_corretor,v_ordem,now()) ON CONFLICT(id) DO UPDATE
    SET ultimo_corretor_id=EXCLUDED.ultimo_corretor_id,ultima_ordem=EXCLUDED.ultima_ordem,updated_at=now();
END;
$function$;
REVOKE ALL ON FUNCTION public.site_receber_contato(uuid,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.site_receber_contato(uuid,text,text,text,text,text) TO anon,authenticated,service_role;
DROP POLICY IF EXISTS "Anon can create site form leads" ON public.leads;