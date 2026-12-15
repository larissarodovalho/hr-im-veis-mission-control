-- Nomes das listas importadas, para o selo "Base ..." na conta (só os nomes; a fila continua restrita a admin/gestor)
CREATE FUNCTION public.fila_rodizio_listas()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT coalesce(array_agg(DISTINCT i.lista ORDER BY i.lista), ARRAY[]::text[])
  FROM public.fila_rodizio_itens i
  WHERE (SELECT auth.uid()) IS NOT NULL AND (SELECT public.crm_user_is_active());
$function$;

REVOKE EXECUTE ON FUNCTION public.fila_rodizio_listas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fila_rodizio_listas() TO authenticated, service_role;