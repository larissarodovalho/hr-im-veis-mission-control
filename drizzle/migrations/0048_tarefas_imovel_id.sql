ALTER TABLE public.tarefas ADD COLUMN imovel_id uuid REFERENCES public.imoveis(id) ON DELETE SET NULL;
CREATE INDEX tarefas_imovel_id_idx ON public.tarefas (imovel_id) WHERE imovel_id IS NOT NULL;
COMMENT ON COLUMN public.tarefas.imovel_id IS 'Imóvel do lembrete de conferência de disponibilidade com o proprietário';