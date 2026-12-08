ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS invista_fora boolean NOT NULL DEFAULT false;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS invista_fora_regiao text;
ALTER TABLE public.imoveis ADD CONSTRAINT imoveis_invista_fora_regiao_check
  CHECK (invista_fora_regiao IS NULL OR invista_fora_regiao IN ('Estados Unidos','São Paulo','Santa Catarina','Nordeste'));

CREATE OR REPLACE VIEW public.imoveis_public AS
SELECT id, codigo, titulo, descricao, tipo, finalidade, status, valor, valor_condominio, valor_iptu,
       quartos, suites, banheiros, vagas, area_total, area_util, area_construida,
       caracteristicas, fotos, destaque, endereco, numero, complemento, bairro, cidade, estado, cep,
       created_at, updated_at, oportunidade, lancamento, gestao_inteligente, valor_original,
       invista_fora, invista_fora_regiao
FROM public.imoveis
WHERE status = 'Disponível' AND publicado = true;