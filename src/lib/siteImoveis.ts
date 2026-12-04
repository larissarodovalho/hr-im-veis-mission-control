import { supabase } from "@/integrations/supabase/client";

/** Imóvel publicado no site, vindo do cadastro do CRM. */
export interface ImovelSite {
  id: string;
  codigo?: string | null;
  titulo: string | null;
  tipo: string | null;
  bairro: string | null;
  cidade: string | null;
  valor: number | null;
  area_total: number | null;
  area_construida: number | null;
  fotos: string[] | null;
  oportunidade?: boolean;
  lancamento?: boolean;
  gestao_inteligente?: boolean;
}

const COLUNAS = "id, codigo, titulo, tipo, bairro, cidade, valor, area_total, area_construida, fotos, oportunidade, lancamento, gestao_inteligente";

export const FAIXAS_VALOR_SITE = [
  { id: "500mil-1mi", minimo: 500000, maximo: 1000000, rotulo: "R$ 500 mil a R$ 1 milhão" },
  ...Array.from({ length: 19 }, (_, i) => ({
    id: `${i + 1}mi-${i + 2}mi`, minimo: (i + 1) * 1000000, maximo: (i + 2) * 1000000,
    rotulo: `R$ ${i + 1} ${i === 0 ? "milhão" : "milhões"} a R$ ${i + 2} milhões`,
  })),
];

/** Aba que, em Casas, mostra só os imóveis classificados como GI - Gestão Inteligente no CRM. */
export const ABA_GI = "GI";
/** Aba que mostra só os imóveis marcados como Oportunidade no CRM. */
export const ABA_OPORTUNIDADES = "Oportunidades";

/** Filtros locais sobre todos os imóveis publicados da categoria, sem novas consultas. */
export function filtrarImoveisSite<T extends Pick<ImovelSite, "bairro" | "valor" | "tipo" | "gestao_inteligente" | "oportunidade">>(
  itens: T[], bairro: string, minimo: number | null, maximo: number | null, tipo = "Todos",
): T[] {
  return itens.filter(i => {
    if (tipo === ABA_GI) { if (i.gestao_inteligente !== true) return false; }
    else if (tipo === ABA_OPORTUNIDADES) { if (i.oportunidade !== true) return false; }
    else if (tipo !== "Todos" && i.tipo !== tipo) return false;
    if (bairro && i.bairro?.trim().toLocaleLowerCase("pt-BR") !== bairro.trim().toLocaleLowerCase("pt-BR")) return false;
    if (minimo === null && maximo === null) return true;
    if (i.valor === null || !Number.isFinite(i.valor) || i.valor <= 0) return false;
    return (minimo === null || i.valor >= minimo) && (maximo === null || i.valor <= maximo);
  });
}

export function valorFiltroSite(texto: string): number | null {
  const digitos = texto.replace(/\D/g, "");
  return digitos ? Number(digitos) : null;
}

export function formatarValorFiltroSite(texto: string): string {
  const valor = valorFiltroSite(texto);
  return valor === null ? "" : valor.toLocaleString("pt-BR");
}

export type CategoriaSite = "casas" | "apartamentos" | "lotes" | "oportunidades" | "lancamentos" | "gi";

type Classificacao = "oportunidade" | "lancamento" | "gestao_inteligente";

/** Regra única de cada categoria: a consulta ao banco e a conferência local leem a mesma descrição. */
export type FiltroCategoria =
  | { coluna: "tipo"; valores: readonly string[] }
  | { coluna: Classificacao; valor: true };

/** Categorias por tipo seguem o tipo cadastrado; as demais, só a classificação marcada no CRM, nunca preço ou destaque. */
const FILTROS_CATEGORIA: Record<CategoriaSite, FiltroCategoria> = {
  casas: { coluna: "tipo", valores: ["Casa", "Sobrado"] },
  apartamentos: { coluna: "tipo", valores: ["Apartamento"] },
  lotes: { coluna: "tipo", valores: ["Terreno", "Lote"] },
  oportunidades: { coluna: "oportunidade", valor: true },
  lancamentos: { coluna: "lancamento", valor: true },
  gi: { coluna: "gestao_inteligente", valor: true },
};

export function filtroCategoria(categoria: CategoriaSite): FiltroCategoria {
  return FILTROS_CATEGORIA[categoria];
}

export function atendeFiltroCategoria(
  imovel: Partial<Record<Classificacao, boolean | null>> & { tipo?: string | null },
  filtro: FiltroCategoria,
): boolean {
  if (filtro.coluna === "tipo") return imovel.tipo != null && filtro.valores.includes(imovel.tipo);
  return imovel[filtro.coluna] === true;
}

export function pertenceCategoria(
  tipo: string | null, categoria: CategoriaSite, oportunidade = false, lancamento = false, gestaoInteligente = false,
): boolean {
  return atendeFiltroCategoria(
    { tipo, oportunidade, lancamento, gestao_inteligente: gestaoInteligente }, filtroCategoria(categoria),
  );
}

/** A visão pública já restringe a disponíveis/publicados; paginação evita truncar a lista. */
export async function buscarImoveisCategoria(categoria: CategoriaSite): Promise<ImovelSite[]> {
  const regra = filtroCategoria(categoria);
  const itens: ImovelSite[] = [];
  const tamanho = 200;
  for (let inicio = 0; ; inicio += tamanho) {
    const consulta = supabase
      .from("imoveis_public" as any)
      .select(COLUNAS);
    const filtro = regra.coluna === "tipo" ? consulta.in("tipo", [...regra.valores]) : consulta.eq(regra.coluna, true);
    const { data, error } = await (filtro
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(inicio, inicio + tamanho - 1) as any);
    if (error) throw error;
    const pagina = (data ?? []) as ImovelSite[];
    itens.push(...pagina);
    if (pagina.length < tamanho) return itens;
  }
}

/** Imóveis GI marcados também como destaque no CRM, os mais recentes primeiro. */
export async function buscarImoveisDestaque(limite = 6): Promise<ImovelSite[]> {
  const { data, error } = await (supabase
    .from("imoveis_public" as any)
    .select(COLUNAS)
    .eq("gestao_inteligente", true)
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
