DO $migration$
DECLARE
  definicao text := pg_get_functiondef('public.chatwoot_receber_conversa(bigint,bigint,text,text)'::regprocedure);
  anterior text := 'WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL';
  novo text := 'WHERE p.participa_rodizio AND p.ativo AND p.chatwoot_agent_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = ''corretor''::public.app_role)';
BEGIN
  IF strpos(definicao, anterior) = 0 THEN
    RAISE EXCEPTION 'Não encontrado o seletor esperado do rodízio';
  END IF;
  EXECUTE replace(definicao, anterior, novo);
END;
$migration$;