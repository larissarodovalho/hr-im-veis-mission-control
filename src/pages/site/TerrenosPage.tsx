import { NavLink } from "@/lib/router-compat";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { SITE_MENU } from "@/lib/siteConfig";
import { CONDOMINIOS_SINOP, contatoCondominio } from "@/lib/siteCondominios";
import { useTituloPagina } from "@/hooks/useTituloPagina";

export default function TerrenosPage() {
  useTituloPagina("terrenos");
  return (
    <>
      <section className="site-secao site-topo-interno">
        <h1 className="site-titulo">terrenos</h1>
        <p className="site-abertura">Condomínios e bairros planejados em Sinop e região.</p>
        <nav className="mt-10 flex justify-center gap-x-8 gap-y-3 flex-wrap" aria-label="Seções de imóveis">
          {SITE_MENU.map(({ rotulo, para }) => (
            <NavLink key={para} to={para} className="site-link border-b-transparent aria-[current=page]:border-current">{rotulo}</NavLink>
          ))}
        </nav>
        <div className="site-condominios">
          {CONDOMINIOS_SINOP.map((condominio, indice) => (
            <article key={condominio.nome} className="site-condominio" aria-label={condominio.nome}>
              <header className="site-condominio-titulo">
                <h2>{condominio.nome}</h2>
                <p>{condominio.local}{condominio.entregue ? " — entregue" : ""}</p>
              </header>
              <div className="site-condominio-fotos" aria-label={`Galeria de ${condominio.nome}`}>
                {condominio.fotos.map((foto, n) => (
                  <a key={foto} href={contatoCondominio(condominio.nome)} target="_blank" rel="noopener noreferrer"
                    aria-label={`Consultar ${condominio.nome} no WhatsApp — foto ${n + 1}`}>
                    <img src={foto} alt={`${condominio.nome}, Sinop — foto ${n + 1}`} width={1400} height={933}
                      loading={indice === 0 && n === 0 ? "eager" : "lazy"} decoding="async" />
                  </a>
                ))}
              </div>
              <a className="site-link site-condominio-contato" href={contatoCondominio(condominio.nome)} target="_blank" rel="noopener noreferrer">chamar no whatsapp</a>
            </article>
          ))}
        </div>
        <p className="site-condominios-origem">Fotos e imagens ilustrativas dos empreendimentos: JMD Hamoa Urbanismo, Bravante Urbanismo, Oásis da Amazônia, Bussolaro e Dilceu Dal Bosco. Disponibilidade de terrenos sob consulta.</p>
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <ContatoWhatsapp mensagem="Olá! Gostaria de conhecer terrenos nos condomínios de Sinop." />
      </section>
    </>
  );
}