import { supabase } from "@/integrations/supabase/client";

/** Imóvel publicado no site, vindo do cadastro do CRM. */
export interface ImovelSite {
  id: string;
  titulo: string | null;
  tipo: string | null;
  bairro: string | null;
  cidade: string | null;
  valor: number | null;
  area_total: number | null;
  area_construida: number | null;
  fotos: string[] | null;
}

const COLUNAS = "id, titulo, tipo, bairro, cidade, valor, area_total, area_construida, fotos";

/** Imóveis marcados como destaque no CRM, os mais recentes primeiro. */
export async function buscarImoveisDestaque(limite = 6): Promise<ImovelSite[]> {
  const { data, error } = await (supabase
    .from("imoveis_public" as any)
    .select(COLUNAS)
    .eq("destaque", true)
    .order("created_at", { ascending: false })
    .limit(limite) as any);
  if (error) throw error;
  return (data ?? []) as ImovelSite[];
}

// Área menor que isto é erro de cadastro (ex.: "1.718" digitado como 1,718 m²) e não é exibida.
const AREA_MINIMA = 20;

function area(valor: number | null | undefined): string | null {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < AREA_MINIMA) return null;
  return Math.round(n).toLocaleString("pt-BR");
}

/** "X m² de terreno · Y m² construídos"; partes sem dado ficam de fora. */
export function linhaAreas(imovel: Pick<ImovelSite, "area_total" | "area_construida">): string {
  const partes: string[] = [];
  const terreno = area(imovel.area_total);
  const construida = area(imovel.area_construida);
  if (terreno) partes.push(`${terreno} m² de terreno`);
  if (construida) partes.push(`${construida} m² construídos`);
  return partes.join(" · ");
}

/** Preço em reais; sem preço, "Consulte o valor". */
export function precoImovel(valor: number | null | undefined): string {
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) return "Consulte o valor";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "Bairro · Cidade", sem repetir nem deixar sobras. */
export function localImovel(imovel: Pick<ImovelSite, "bairro" | "cidade">): string {
  return [imovel.bairro, imovel.cidade].map((p) => p?.trim()).filter(Boolean).join(" · ");
}
