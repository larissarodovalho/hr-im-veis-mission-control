/** Dados fixos do site público: menu, contatos e páginas ainda no layout antigo. */

export const SITE_MENU = [
  { rotulo: "casas", para: "/casas" },
  { rotulo: "apartamentos", para: "/apartamentos" },
  { rotulo: "terrenos", para: "/lotes" },
  { rotulo: "oportunidades", para: "/oportunidades" },
  { rotulo: "lançamentos", para: "/lancamentos" },
  { rotulo: "gi - gestão inteligente", para: "/gestao-inteligente" },
  { rotulo: "invista fora", para: "/invista-fora" },
  { rotulo: "venda conosco", para: "/venda-conosco" },
] as const;

export const SITE_CONTATOS = {
  whatsappRotulo: "(66) 99275-2065",
  whatsappUrl: "https://wa.me/5566992752065",
  instagramUrl: "https://www.instagram.com/hrimoveissinop/",
  youtubeUrl: "https://www.youtube.com/@HRIm%C3%B3veis-j5q",
  privacidadeUrl: "https://hansrodovalho.com.br/politica-de-privacidade",
  creci: "J-18050",
  endereco: "Av. dos Ingás, 2075",
  bairroCidade: "Jardim Maringá — Sinop, MT",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Av. dos Ingás, 2075, Jardim Maringá, Sinop, MT"),
} as const;

/**
 * Páginas que ainda usam o layout escuro anterior. Saem desta lista conforme
 * cada uma é refeita na nova identidade.
 */
const ROTAS_LEGADAS = ["/imoveis", "/sobre", "/contato"];

export function ehPaginaLegada(pathname: string): boolean {
  return ROTAS_LEGADAS.some((r) => pathname === r || pathname.startsWith(r + "/"));
}

/** Páginas que começam com foto ou vídeo em tela inteira: o cabeçalho fica transparente no topo. */
export function temCapa(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/imovel/");
}

/** Páginas que já trazem a seção de contato com o WhatsApp: o atalho flutuante não aparece nelas. */
export function temFormulario(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/imovel/");
}

/** Tours no YouTube. O primeiro aparece em destaque na página inicial. */
export const SITE_TOURS = [
  {
    id: "tZC5HfiYYkg",
    titulo: "Tour pela casa de 23 milhões em Sinop · living, cozinha, cinema e closet",
  },
] as const;

export interface DadosContato {
  nome: string;
  telefone: string;
  email?: string;
  mensagem?: string;
}

/**
 * Lead gravado no CRM a partir do formulário do site. Entra em "Novo Lead",
 * com a página de origem anotada nas observações.
 */
export function montarLeadDoSite(dados: DadosContato, pagina: string) {
  const mensagem = dados.mensagem?.trim();
  const origemPagina = `Enviado pelo site (${pagina}).`;
  return {
    nome: dados.nome.trim(),
    telefone: dados.telefone.trim(),
    email: dados.email?.trim() || null,
    observacoes: mensagem ? `${mensagem}\n\n${origemPagina}` : origemPagina,
    origem: "Formulário Site",
    status: "novo",
    etapa_funil: "Novo Lead",
    tags: ["site"],
  };
}

/** Link do WhatsApp do site com uma mensagem pronta. */
export function linkWhatsApp(mensagem: string): string {
  return `${SITE_CONTATOS.whatsappUrl}?text=${encodeURIComponent(mensagem)}`;
}

/** Nome digitado no site: sem pontos nem quebras (o ponto fecha a frase lida pelo CRM); vazio quando curto demais. */
export function limparNomeContato(nome: string): string {
  const limpo = nome.replace(/[.\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80).trim();
  return limpo.length >= 2 ? limpo : "";
}

/** Rótulo de página para a mensagem: "gi - gestão inteligente" vira "GI - Gestão Inteligente". */
function rotuloPagina(rotulo: string): string {
  return rotulo.split(" ").map((p) => (p === "gi" ? "GI" : p.charAt(0).toUpperCase() + p.slice(1))).join(" ");
}

/**
 * De onde o contato veio, para a última linha da mensagem do WhatsApp (pedido da Larissa em 08/12/2026).
 * `detalhe` é o imóvel (código · nome) na página do imóvel ou o empreendimento clicado nas galerias.
 */
export function origemContato(pathname: string, detalhe?: string | null): string {
  const extra = detalhe?.replace(/\s+/g, " ").trim();
  if (pathname.startsWith("/imovel/")) return extra ? `página do imóvel ${extra}` : "página de imóvel";
  const item = SITE_MENU.find((m) => m.para === pathname);
  const pagina = pathname === "/" ? "página inicial"
    : pathname === "/busca" ? "página Busca"
    : item ? `página ${rotuloPagina(item.rotulo)}`
    : `página ${pathname}`;
  return extra ? `${pagina}, empreendimento ${extra}` : pagina;
}

/**
 * Acrescenta "Meu nome é …." ao início da mensagem de um link de WhatsApp do site e, no fim, a linha de origem.
 * O recebimento das conversas (`nomeDoSite`, em chatwoot-payload) lê exatamente a frase do nome.
 */
export function linkWhatsAppComNome(href: string, nome: string, origem?: string): string {
  const limpo = limparNomeContato(nome);
  if (!limpo) return href;
  const resto = (new URL(href).searchParams.get("text") ?? "").replace(/^Olá!\s*/, "");
  const rodape = origem ? `\nOrigem: site HR Imóveis, ${origem}` : "";
  return linkWhatsApp(`Olá! Meu nome é ${limpo}.${resto ? ` ${resto}` : ""}${rodape}`);
}
