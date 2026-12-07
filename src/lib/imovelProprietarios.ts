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

const semAcento = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Filtro da aba Imóveis: parte do nome (sem acento/caixa) ou dígitos do telefone do proprietário. */
export function proprietarioCorresponde(proprietario: ProprietarioImovel | undefined, busca: string): boolean {
  const termo = semAcento(busca);
  if (!termo) return true;
  if (!proprietario) return false;
  if (semAcento(proprietario.nome ?? "").includes(termo)) return true;
  const digitos = busca.replace(/\D/g, "");
  const soTelefone = digitos.length > 0 && !/[a-zA-ZÀ-ÿ]/.test(busca);
  return soTelefone && (proprietario.telefone ?? "").replace(/\D/g, "").includes(digitos);
}
