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

/** Área em m² no padrão brasileiro, ou null quando não há dado confiável. */
export function area(valor: number | null | undefined): string | null {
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

/** Imóvel completo para a página de detalhe. */
export interface ImovelSiteDetalhe extends ImovelSite {
  codigo: string | null;
  descricao: string | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  caracteristicas: string[] | null;
}

export async function buscarImovel(id: string): Promise<ImovelSiteDetalhe | null> {
  const { data, error } = await (supabase.from("imoveis_public" as any).select("*").eq("id", id).maybeSingle() as any);
  if (error) throw error;
  return (data ?? null) as ImovelSiteDetalhe | null;
}

export interface ItemFicha {
  valor: string;
  rotulo: string;
}

/** Ficha em números grandes: só entram os itens com dado. */
export function fichaImovel(
  imovel: Pick<ImovelSiteDetalhe, "area_total" | "area_construida" | "quartos" | "suites" | "banheiros" | "vagas">,
): ItemFicha[] {
  const itens: ItemFicha[] = [];
  const terreno = area(imovel.area_total);
  const construida = area(imovel.area_construida);
  if (terreno) itens.push({ valor: `${terreno} m²`, rotulo: "terreno" });
  if (construida) itens.push({ valor: `${construida} m²`, rotulo: "construída" });
  const contagem = (n: number | null, um: string, varios: string) => {
    if (n && n > 0) itens.push({ valor: String(n), rotulo: n === 1 ? um : varios });
  };
  contagem(imovel.quartos, "quarto", "quartos");
  contagem(imovel.suites, "suíte", "suítes");
  contagem(imovel.banheiros, "banheiro", "banheiros");
  contagem(imovel.vagas, "vaga", "vagas");
  return itens;
}
