import { supabase } from "@/integrations/supabase/client";

export type ProprietarioImovel = { nome: string; telefone: string | null };

export async function consultarProprietariosImoveis(ids: string[]): Promise<Record<string, ProprietarioImovel>> {
  const unicos = [...new Set(ids)];
  const resultado: Record<string, ProprietarioImovel> = {};
  for (let inicio = 0; inicio < unicos.length; inicio += 200) {
    const { data, error } = await supabase.rpc("consultar_proprietarios_imoveis", { p_imovel_ids: unicos.slice(inicio, inicio + 200) });
    if (error) throw error;
    for (const row of data ?? []) resultado[row.imovel_id] = { nome: row.nome, telefone: row.telefone };
  }
  return resultado;
}