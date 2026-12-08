import { supabase } from "@/integrations/supabase/client";
import type { ImovelSite } from "@/lib/siteImoveis";

/** Critérios extraídos do texto digitado na busca do site. */
export interface FiltrosBusca {
  tipos: string[];
  bairros: string[];
  /** Quantidade exata de quartos ou suítes pedida. */
  quartos: number | null;
  /** Quantidade exata de banheiros pedida. */
  banheiros: number | null;
  /** Quantidade exata de vagas de garagem pedida. */
  vagas: number | null;
  valorMin: number | null;
  valorMax: number | null;
  areaMin: number | null;
  lancamento: boolean;
  oportunidade: boolean;
  palavras: string[];
}

/** Imóvel publicado com os campos que a busca compara. */
export interface ImovelBusca extends ImovelSite {
  codigo: string | null;
  descricao: string | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  caracteristicas: string[] | null;
}

export const BUSCA_TAMANHO_MAXIMO = 200;

export const FILTROS_VAZIOS: FiltrosBusca = {
  tipos: [], bairros: [], quartos: null, banheiros: null, vagas: null,
  valorMin: null, valorMax: null, areaMin: null, lancamento: false, oportunidade: false, palavras: [],
};

/** Minúsculas, sem acentos e sem pontuação nas pontas, para comparar textos digitados. */
export function normalizarBusca(texto: string | null | undefined): string {
  return (texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** "hr-0128", "HR 128" ou "0128" viram "HR-0128"; qualquer outro texto não é código. */
export function codigoDaBusca(texto: string): string | null {
  const m = texto.trim().match(/^hr[-\s]?(\d{1,4})$/i) ?? texto.trim().match(/^(\d{4})$/);
  return m ? `HR-${m[1]!.padStart(4, "0")}` : null;
}

const PALAVRAS_IGNORADAS = new Set([
  "com", "sem", "para", "por", "que", "uma", "uns", "umas", "dos", "das", "nos", "nas", "ate", "mil", "milhao", "milhoes",
  "quero", "queria", "procuro", "busco", "preciso", "gostaria", "imovel", "imoveis", "sinop", "reais", "mais", "menos",
  "acima", "abaixo", "partir", "bairro", "condominio", "residencial", "pelo", "pela", "tem", "tenha", "ter", "ou", "de", "em",
]);

function valorEmReais(numero: string, unidade: string | undefined): number | null {
  const semMilhar = /^\d{1,3}(\.\d{3})+$/.test(numero) ? numero.replace(/\./g, "") : numero.replace(",", ".");
  const n = Number(semMilhar);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (!unidade) return n >= 1000 ? n : null;
  return unidade === "mil" ? n * 1_000 : n * 1_000_000;
}

/**
 * Leitura simples do texto, sem IA: usada quando a interpretação inteligente
 * não responde, para a busca nunca ficar fora do ar.
 */
export function interpretarBuscaLocal(texto: string): FiltrosBusca {
  let t = normalizarBusca(texto.replace(/(\d)[.,](\d)/g, "$1§$2")).replace(/(\d) (?=\d)/g, "$1 ");
  // normalizarBusca troca pontuação por espaço; os números com separador são lidos do texto original.
  const original = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filtros: FiltrosBusca = { ...FILTROS_VAZIOS, tipos: [], bairros: [], palavras: [] };

  if (/\bsobrados?\b/.test(t)) filtros.tipos.push("Sobrado");
  if (/\bcasas?\b/.test(t)) filtros.tipos.push("Casa", ...(filtros.tipos.includes("Sobrado") ? [] : ["Sobrado"]));
  if (/\b(apartamentos?|aptos?|ap)\b/.test(t)) filtros.tipos.push("Apartamento");
  if (/\b(terrenos?|lotes?)\b/.test(t)) filtros.tipos.push("Terreno", "Lote");
  if (/\blancamentos?\b/.test(t)) filtros.lancamento = true;
  if (/\boportunidades?\b/.test(t)) filtros.oportunidade = true;

  const contagem = (padrao: string): number | null => {
    const m = t.match(new RegExp(`\\b(\\d{1,2}) (?:ou mais )?(?:${padrao})\\b`));
    return m ? Number(m[1]) : null;
  };
  filtros.quartos = contagem("quartos?|suites?|dormitorios?");
  filtros.banheiros = contagem("banheiros?");
  filtros.vagas = contagem("vagas?|garage(?:m|ns)|carros?");

  const valor = /(ate|abaixo de|menos de|maximo de|acima de|a partir de|mais de|minimo de)\s*(?:r\$\s*)?(\d[\d.,]*)\s*(mil|milhao|milhoes|mi)?\b/g;
  for (const m of original.matchAll(valor)) {
    const reais = valorEmReais(m[2]!.replace(/[.,]$/, ""), m[3] === "mi" ? "milhao" : m[3]);
    if (reais === null) continue;
    if (/^(ate|abaixo|menos|maximo)/.test(m[1]!)) filtros.valorMax = reais;
    else filtros.valorMin = reais;
  }

  t = t.replace(/\b\d+\b/g, " ");
  const jaLidas = /^(casas?|sobrados?|apartamentos?|aptos?|terrenos?|lotes?|lancamentos?|oportunidades?|quartos?|suites?|dormitorios?|banheiros?|vagas?|garage(?:m|ns)|carros?)$/;
  filtros.palavras = [...new Set(t.split(" ").filter(p => p.length >= 3 && !PALAVRAS_IGNORADAS.has(p) && !jaLidas.test(p)))];
  return filtros;
}

function numero(valor: unknown): number {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

/** Aplica os critérios da busca; todos precisam ser atendidos. */
export function filtrarBusca<T extends ImovelBusca>(itens: T[], filtros: FiltrosBusca): T[] {
  const bairros = filtros.bairros.map(normalizarBusca).filter(Boolean);
  const palavras = filtros.palavras.map(normalizarBusca).filter(Boolean);
  return itens.filter(i => {
    if (filtros.tipos.length && !(i.tipo && filtros.tipos.includes(i.tipo))) return false;
    if (bairros.length && !bairros.includes(normalizarBusca(i.bairro))) return false;
    // Quantidade exata, a pedido da dona do site; o cadastro pode trazer o total em quartos ou em suítes.
    if (filtros.quartos !== null && numero(i.quartos) !== filtros.quartos && numero(i.suites) !== filtros.quartos) return false;
    if (filtros.banheiros !== null && numero(i.banheiros) !== filtros.banheiros) return false;
    if (filtros.vagas !== null && numero(i.vagas) !== filtros.vagas) return false;
    if (filtros.areaMin !== null && Math.max(numero(i.area_construida), numero(i.area_total), numero(i.area_util)) < filtros.areaMin) return false;
    if (filtros.valorMin !== null || filtros.valorMax !== null) {
      const valor = numero(i.valor);
      if (valor <= 0) return false;
      if (filtros.valorMin !== null && valor < filtros.valorMin) return false;
      if (filtros.valorMax !== null && valor > filtros.valorMax) return false;
    }
    if (filtros.lancamento && !i.lancamento) return false;
    if (filtros.oportunidade && !i.oportunidade) return false;
    if (palavras.length) {
      const texto = normalizarBusca([i.titulo, i.tipo, i.bairro, i.codigo, i.descricao, ...(i.caracteristicas ?? [])].join(" "));
      if (!palavras.every(p => texto.includes(p))) return false;
    }
    return true;
  });
}

export function temCriterios(filtros: FiltrosBusca): boolean {
  return Boolean(
    filtros.tipos.length || filtros.bairros.length || filtros.palavras.length || filtros.lancamento || filtros.oportunidade ||
    [filtros.quartos, filtros.banheiros, filtros.vagas, filtros.valorMin, filtros.valorMax, filtros.areaMin].some(v => v !== null),
  );
}

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const quantidade = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Como a busca foi entendida, em texto, para o visitante conferir. */
export function resumoFiltros(filtros: FiltrosBusca): string {
  const partes: string[] = [];
  if (filtros.tipos.length) partes.push(filtros.tipos.join(" ou ").toLowerCase());
  if (filtros.quartos !== null) partes.push(quantidade(filtros.quartos, "quarto", "quartos"));
  if (filtros.banheiros !== null) partes.push(quantidade(filtros.banheiros, "banheiro", "banheiros"));
  if (filtros.vagas !== null) partes.push(quantidade(filtros.vagas, "vaga", "vagas"));
  if (filtros.areaMin !== null) partes.push(`a partir de ${filtros.areaMin.toLocaleString("pt-BR")} m²`);
  if (filtros.valorMin !== null) partes.push(`a partir de ${reais(filtros.valorMin)}`);
  if (filtros.valorMax !== null) partes.push(`até ${reais(filtros.valorMax)}`);
  const bairros = [...new Map(filtros.bairros.map(b => [normalizarBusca(b), b.trim().replace(/[,;]+$/, "")])).values()];
  if (bairros.length) partes.push(bairros.join(" ou "));
  if (filtros.lancamento) partes.push("lançamento");
  if (filtros.oportunidade) partes.push("oportunidade");
  partes.push(...filtros.palavras);
  return partes.join(" · ");
}

const COLUNAS_BUSCA =
  "id, codigo, titulo, descricao, tipo, bairro, cidade, valor, valor_original, area_total, area_construida, area_util, quartos, suites, banheiros, vagas, caracteristicas, fotos, oportunidade, lancamento";

/** Todos os imóveis publicados e disponíveis; a paginação evita truncar a lista. */
export async function buscarImoveisBusca(): Promise<ImovelBusca[]> {
  const itens: ImovelBusca[] = [];
  const tamanho = 200;
  for (let inicio = 0; ; inicio += tamanho) {
    const { data, error } = await (supabase
      .from("imoveis_public" as any)
      .select(COLUNAS_BUSCA)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(inicio, inicio + tamanho - 1) as any);
    if (error) throw error;
    const pagina = (data ?? []) as ImovelBusca[];
    itens.push(...pagina);
    if (pagina.length < tamanho) return itens;
  }
}

function filtrosValidos(dados: unknown): FiltrosBusca | null {
  const d = dados as Partial<FiltrosBusca> | null;
  if (!d || typeof d !== "object") return null;
  const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
  return {
    tipos: lista(d.tipos), bairros: lista(d.bairros), palavras: lista(d.palavras),
    quartos: num(d.quartos), banheiros: num(d.banheiros), vagas: num(d.vagas),
    valorMin: num(d.valorMin), valorMax: num(d.valorMax), areaMin: num(d.areaMin),
    lancamento: d.lancamento === true, oportunidade: d.oportunidade === true,
  };
}

/** Interpreta o texto com IA; se ela não responder, usa a leitura simples. */
export async function interpretarBusca(texto: string): Promise<FiltrosBusca> {
  try {
    // Carregado sob demanda: a interpretação com IA roda no servidor do próprio site.
    const { interpretarBuscaSite } = await import("@/lib/siteBusca.functions");
    const data = await interpretarBuscaSite({ data: { q: texto } });
    const filtros = filtrosValidos(data.filtros);
    if (filtros) return filtros;
  } catch (erro) {
    console.warn("Busca inteligente indisponível; usando a leitura simples.", erro);
  }
  return interpretarBuscaLocal(texto);
}
