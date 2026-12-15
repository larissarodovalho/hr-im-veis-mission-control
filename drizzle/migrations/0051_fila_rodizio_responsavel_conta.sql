-- Cliente de lista importada: a conta acompanha o corretor do lead ao voltar para a conta ou ser transferido
CREATE FUNCTION public.fila_rodizio_conta_segue_corretor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.conta_id IS NULL OR NEW.corretor_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.corretor_id IS NOT DISTINCT FROM OLD.corretor_id
     AND NOT (OLD.reaberto_em IS NOT NULL AND NEW.reaberto_em IS NULL) THEN
    RETURN NEW;
  END IF;
  UPDATE public.contas c SET responsavel_id = NEW.corretor_id
  WHERE c.id = NEW.conta_id
    AND c.responsavel_id IS DISTINCT FROM NEW.corretor_id
    AND EXISTS (SELECT 1 FROM public.fila_rodizio_itens i WHERE i.conta_id = c.id AND i.liberado_em IS NOT NULL);
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.fila_rodizio_conta_segue_corretor() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER leads_fila_rodizio_conta_segue_corretor
AFTER UPDATE OF corretor_id, reaberto_em ON public.leads
FOR EACH ROW EXECUTE FUNCTION public.fila_rodizio_conta_segue_corretor();