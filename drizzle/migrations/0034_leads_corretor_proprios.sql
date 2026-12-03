CREATE POLICY "Corretor ve os proprios leads" ON public.leads FOR SELECT TO authenticated
  USING (corretor_id = auth.uid() AND public.has_role(auth.uid(), 'corretor'::public.app_role));

CREATE POLICY "Corretor atualiza os proprios leads" ON public.leads FOR UPDATE TO authenticated
  USING (corretor_id = auth.uid() AND public.has_role(auth.uid(), 'corretor'::public.app_role))
  WITH CHECK (corretor_id = auth.uid() AND public.has_role(auth.uid(), 'corretor'::public.app_role));

CREATE INDEX IF NOT EXISTS leads_corretor_id_idx ON public.leads (corretor_id);