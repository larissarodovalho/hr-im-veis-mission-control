ALTER TABLE public.imoveis DROP CONSTRAINT imoveis_invista_fora_regiao_check;
ALTER TABLE public.imoveis ADD CONSTRAINT imoveis_invista_fora_regiao_check
  CHECK (invista_fora_regiao IS NULL OR invista_fora_regiao = ANY (ARRAY['Estados Unidos'::text, 'São Paulo'::text, 'Rio de Janeiro'::text, 'Santa Catarina'::text, 'Nordeste'::text]));