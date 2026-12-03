/** Dados fixos do site público: menu, contatos e páginas ainda no layout antigo. */

export const SITE_MENU = [
  { rotulo: "casas", para: "/casas" },
  { rotulo: "gi", para: "/gestao-inteligente" },
  { rotulo: "apartamentos", para: "/apartamentos" },
  { rotulo: "oportunidades", para: "/oportunidades" },
  { rotulo: "lotes", para: "/lotes" },
  { rotulo: "venda conosco", para: "/venda-conosco" },
] as const;

export const SITE_CONTATOS = {
  whatsappRotulo: "(66) 99275-2065",
  whatsappUrl: "https://wa.me/5566992752065",
  instagramUrl: "https://www.instagram.com/hansrodovalho/",
  youtubeUrl: "https://www.youtube.com/@HRIm%C3%B3veis-j5q",
  privacidadeUrl: "https://hansrodovalho.com.br/politica-de-privacidade",
  creci: "J-18050",
} as const;

/**
 * Páginas que ainda usam o layout escuro anterior. Saem desta lista conforme
 * cada uma é refeita na nova identidade.
 */
const ROTAS_LEGADAS = ["/imoveis", "/imovel", "/sobre", "/contato"];

export function ehPaginaLegada(pathname: string): boolean {
  if (pathname === "/") return true;
  return ROTAS_LEGADAS.some((r) => pathname === r || pathname.startsWith(r + "/"));
}
