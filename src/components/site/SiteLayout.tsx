import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "@/lib/router-compat";
import IconeLupa from "./IconeLupa";
import ScrollToTop from "./ScrollToTop";
import SiteLogo from "./SiteLogo";
import SiteMenu from "./SiteMenu";
import SiteFooter from "./SiteFooter";
import { useTrackPageview } from "@/lib/siteAnalytics";
import { ehPaginaLegada, linkWhatsApp, temCapa, temFormulario } from "@/lib/siteConfig";

/** Moldura do site público: cabeçalho fixo, menu lateral, conteúdo e rodapé. */
export default function SiteLayout() {
  const { pathname } = useLocation();
  const legado = ehPaginaLegada(pathname);
  const [rolou, setRolou] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [focarBusca, setFocarBusca] = useState(false);
  useTrackPageview();

  // Fundo aparece depois de 60px; some ao rolar para baixo e volta ao rolar para cima.
  useEffect(() => {
    let ultimo = window.scrollY;
    const aoRolar = () => {
      const y = window.scrollY;
      setRolou(y > 60);
      if (Math.abs(y - ultimo) > 6) {
        setOculto(y > ultimo && y > 120);
        ultimo = y;
      }
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    setMenuAberto(false);
    setOculto(false);
  }, [pathname]);

  const fecharMenu = useCallback(() => setMenuAberto(false), []);

  return (
    <div className="site">
      <ScrollToTop />

      <header
        className="site-cabecalho site-tipo"
        data-sobre-foto={(legado || temCapa(pathname)) && !rolou}
        data-oculto={oculto && !menuAberto}
      >
        <Link to="/" className="site-logo" aria-label="HR Imóveis, página inicial">
          <SiteLogo />
        </Link>
        <div className="site-cabecalho-acoes">
          <button
            type="button"
            className="site-lupa"
            onClick={() => {
              setFocarBusca(true);
              setMenuAberto(true);
            }}
            aria-label="Buscar imóvel"
          >
            <IconeLupa />
          </button>
          <button
            type="button"
            className="site-hamburguer"
            onClick={() => {
              setFocarBusca(false);
              setMenuAberto(true);
            }}
            aria-label="Abrir menu"
            aria-expanded={menuAberto}
            aria-controls="site-menu"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <SiteMenu aberto={menuAberto} aoFechar={fecharMenu} focarBusca={focarBusca} />

      <main className={legado ? "flex-1 site-legado" : "flex-1 site-tipo"}>
        <Outlet />
      </main>

      {!temFormulario(pathname) && (
        <a
          className="site-contato-flutuante site-tipo"
          href={linkWhatsApp("Olá! Vim pelo site da HR Imóveis e gostaria de atendimento.")}
          target="_blank"
          rel="noopener noreferrer"
        >
          chamar no whatsapp
        </a>
      )}

      <SiteFooter />
    </div>
  );
}
