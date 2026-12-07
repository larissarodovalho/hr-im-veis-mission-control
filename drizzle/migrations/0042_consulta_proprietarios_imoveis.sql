CREATE OR REPLACE FUNCTION public.consultar_proprietarios_imoveis(p_imovel_ids uuid[])
RETURNS TABLE(imovel_id uuid, nome text, telefone text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.crm_user_is_active() THEN
    RAISE EXCEPTION 'Acesso não autorizado' USING ERRCODE = '42501';
  END IF;
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor') OR public.has_role(auth.uid(), 'corretor') OR public.has_role(auth.uid(), 'marketing')) THEN
    RAISE EXCEPTION 'Acesso não autorizado' USING ERRCODE = '42501';
  END IF;
  IF coalesce(cardinality(p_imovel_ids), 0) > 200 THEN
    RAISE EXCEPTION 'Consulte no máximo 200 imóveis por vez';
  END IF;
  RETURN QUERY SELECT i.id, c.nome::text, c.telefone::text
  FROM public.imoveis i JOIN public.contas c ON c.id = i.proprietario_id
  WHERE i.id = ANY(p_imovel_ids);
END;
$$;
REVOKE ALL ON FUNCTION public.consultar_proprietarios_imoveis(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consultar_proprietarios_imoveis(uuid[]) TO authenticated, service_role;
COMMENT ON FUNCTION public.consultar_proprietarios_imoveis(uuid[]) IS 'Consulta privada apenas de nome/telefone do proprietário dos imóveis acessíveis aos papéis ativos da equipe; espelha Staff sees all imoveis sem ampliar RLS de contas.';