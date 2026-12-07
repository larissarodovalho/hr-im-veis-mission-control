import { supabase } from "@/integrations/supabase/client";
import type { DadosContato } from "@/lib/siteConfig";

/** Only the server chooses the broker and derives authenticated ownership. */
export async function enviarContatoDoSite(dados: DadosContato, pagina: string, submissionId: string) {
  const { error } = await supabase.rpc("site_receber_contato", {
    p_submission_id: submissionId,
    p_nome: dados.nome.trim(),
    p_telefone: dados.telefone.trim(),
    p_email: (dados.email?.trim() || null) as unknown as string,
    p_mensagem: (dados.mensagem?.trim() || null) as unknown as string,
    p_pagina: pagina,
  });
  if (error) throw new Error("Não foi possível enviar agora. Confira os dados e tente novamente em instantes.");
}