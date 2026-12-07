import { NavLink } from "@/lib/router-compat";
import GaleriasEmpreendimentos from "@/components/site/GaleriasEmpreendimentos";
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
        <GaleriasEmpreendimentos itens={CONDOMINIOS_SINOP} contato={contatoCondominio}
          origem="Fotos e imagens ilustrativas dos empreendimentos: JMD Hamoa Urbanismo, Bravante Urbanismo, Oásis da Amazônia, Bussolaro e Dilceu Dal Bosco. Disponibilidade de terrenos sob consulta." />
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <ContatoWhatsapp mensagem="Olá! Gostaria de conhecer terrenos nos condomínios de Sinop." />
      </section>
    </>
  );
}