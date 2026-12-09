export const SITE_GTM_ID = "GTM-NKR6RHQT";

const PAGINAS = new Set([
  "/", "/casas", "/apartamentos", "/lotes", "/oportunidades", "/lancamentos",
  "/gestao-inteligente", "/invista-fora", "/venda-conosco", "/sobre", "/contato",
  "/busca", "/imoveis",
]);

export function paginaPublicaGtm(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return PAGINAS.has(path) || /^\/imovel\/[^/]+$/.test(path);
}

type CamadaDados = Record<string, unknown>[];
type JanelaGtm = Window & { dataLayer?: CamadaDados };
let instalado = false;
let ultimaPagina: string | null = null;

/** GTM is intentionally loaded only by SiteLayout, never by the root/CRM. */
export function iniciarTagManager(): void {
  if (instalado || !paginaPublicaGtm(window.location.pathname)) return;
  instalado = true;
  const janela = window as JanelaGtm;
  janela.dataLayer ??= [];
  janela.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

  // Loaded tags cannot be reliably unloaded. Leave the public site with a new
  // document, including programmatic navigation, so they cannot follow CRM use.
  for (const metodo of ["pushState", "replaceState"] as const) {
    const original = window.history[metodo].bind(window.history);
    window.history[metodo] = (data: unknown, unused: string, url?: string | URL | null) => {
      if (url != null) {
        const destino = new URL(String(url), window.location.href);
        if (destino.origin === window.location.origin && !paginaPublicaGtm(destino.pathname)) {
          window.location.assign(destino.href);
          return;
        }
      }
      original(data, unused, url);
    };
  }
  window.addEventListener("popstate", () => {
    if (!paginaPublicaGtm(window.location.pathname)) window.location.reload();
  });

  const script = document.createElement("script");
  script.id = "hr-site-gtm";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${SITE_GTM_ID}`;
  document.head.appendChild(script);
}

/** Custom GTM trigger; do not also enable GA4 history pageviews for this tag. */
export function registrarPaginaTagManager(pathname: string): void {
  if (!paginaPublicaGtm(pathname) || pathname === ultimaPagina) return;
  iniciarTagManager();
  ultimaPagina = pathname;
  (window as JanelaGtm).dataLayer?.push({ event: "site_page_view", page_path: pathname });
}