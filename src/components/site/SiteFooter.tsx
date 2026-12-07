import { Link, NavLink } from "@/lib/router-compat";
import { SITE_CONTATOS, SITE_MENU } from "@/lib/siteConfig";
import SiteLogo from "./SiteLogo";

/** Faixa diagonal + rodapé marrom centralizado. */
export default function SiteFooter() {
  return (
    <>
      <div className="site-faixa-diagonal" aria-hidden="true" />
      <footer className="site-rodape site-tipo">
        <Link to="/" className="site-rodape-logo" aria-label="HR Imóveis, página inicial">
          <SiteLogo />
        </Link>
        <p className="mt-2">{SITE_CONTATOS.creci}</p>

        <nav aria-label="Rodapé" className="mt-10">
          <ul>
            {SITE_MENU.map((item) => (
              <li key={item.para}>
                <NavLink to={item.para}>{item.rotulo}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Contato" className="mt-8">
          <ul>
            <li>
              <a href={SITE_CONTATOS.whatsappUrl} target="_blank" rel="noopener noreferrer">
                whatsapp {SITE_CONTATOS.whatsappRotulo}
              </a>
            </li>
            <li>
              <a href={SITE_CONTATOS.instagramUrl} target="_blank" rel="noopener noreferrer">
                instagram
              </a>
            </li>
            <li>
              <a href={SITE_CONTATOS.youtubeUrl} target="_blank" rel="noopener noreferrer">
                youtube
              </a>
            </li>
            <li>
              <a href={SITE_CONTATOS.privacidadeUrl} target="_blank" rel="noopener noreferrer">
                política de privacidade
              </a>
            </li>
          </ul>
        </nav>

        <address className="mt-8 not-italic px-4">
          <a href={SITE_CONTATOS.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Abrir endereço da HR Imóveis no Google Maps">
            {SITE_CONTATOS.endereco}<br />
            {SITE_CONTATOS.bairroCidade}
          </a>
        </address>

        <p className="mt-12">© HR Imóveis · Sinop, MT · Todos os direitos reservados</p>
      </footer>
    </>
  );
}
