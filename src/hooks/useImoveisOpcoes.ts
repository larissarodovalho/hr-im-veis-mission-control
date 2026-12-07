import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ImovelOpcao = { id: string; nome: string };

export const rotuloImovel = (i: { codigo?: string | null; titulo?: string | null }) =>
  [i.codigo, i.titulo].filter(Boolean).join(" — ") || "Imóvel sem nome";

/** Lista de imóveis do CRM para seleção (código e nome), em ordem de código. */
export function useImoveisOpcoes(enabled = true) {
  return useQuery({
    queryKey: ["imoveis-opcoes"],
    enabled,
    staleTime: 60_000,
    queryFn: async (): Promise<ImovelOpcao[]> => {
      const out: ImovelOpcao[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from("imoveis").select("id, codigo, titulo").order("codigo", { ascending: true }).order("id").range(from, from + 999);
        if (error) throw error;
        out.push(...(data ?? []).map((i) => ({ id: i.id, nome: rotuloImovel(i) })));
        if (!data || data.length < 1000) break;
      }
      return out;
    },
  });
}
