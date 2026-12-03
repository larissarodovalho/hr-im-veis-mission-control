ALTER TABLE public.imoveis ADD COLUMN oportunidade boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.imoveis.oportunidade IS 'Classificação editorial para a seção Oportunidades do site, independente do tipo e da publicação.';
CREATE OR REPLACE VIEW public.imoveis_public WITH (security_invoker=true) AS
SELECT id, codigo, titulo, descricao, tipo, finalidade, status, valor, valor_condominio, valor_iptu, quartos, suites, banheiros, vagas, area_total, area_util, area_construida, caracteristicas, fotos, destaque, endereco, numero, complemento, bairro, cidade, estado, cep, created_at, updated_at, oportunidade
FROM public.imoveis WHERE status = 'Disponível' AND publicado = true;
GRANT SELECT ON public.imoveis_public TO anon, authenticated, service_role;