import { useEffect, useRef } from "react";
import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import video1080 from "@/assets/site/home-1080.mp4.asset.json";
import video720 from "@/assets/site/home-720.mp4.asset.json";
import capa from "@/assets/site/home-capa.jpg.asset.json";
import fotoEscritorio from "@/assets/site/sobre-escritorio.jpg.asset.json";
import CartaoImovel from "@/components/site/CartaoImovel";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import Revelar from "@/components/site/Revelar";
import TourYoutube from "@/components/site/TourYoutube";
import { SITE_CONTATOS, SITE_TOURS } from "@/lib/siteConfig";
import { buscarImoveisDestaque } from "@/lib/siteImoveis";

/** Página inicial: capa em vídeo, destaques, tours, sobre nós e fale conosco (WhatsApp). */
export default function HomePage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Cópia leve no celular; quem pede menos movimento vê só a imagem de espera.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.src = window.matchMedia("(max-width: 720px)").matches ? video720.url : video1080.url;
    v.play().catch(() => {});
  }, []);

  const destaques = useQuery({ queryKey: ["site", "imoveis-destaque", 6], queryFn: () => buscarImoveisDestaque(6) });

  return (
    <>
      <section className="site-capa" aria-label="vídeo de abertura">
        <video ref={videoRef} muted loop playsInline preload="metadata" poster={capa.url} aria-hidden="true" />
      </section>

      <section className="site-secao" id="destaques">
        <Revelar>
          <h2 className="site-titulo">gi - gestão inteligente</h2>
          <p className="site-abertura">Uma seleção dos principais imóveis da HR em Sinop.</p>
        </Revelar>
        {destaques.isError ? (
          <p className="site-vazio">Não foi possível carregar os imóveis agora. Tente novamente em instantes.</p>
        ) : destaques.isLoading ? (
          <div className="site-grade" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="site-card-foto" />
            ))}
          </div>
        ) : destaques.data?.length ? (
          <div className="site-grade">
            {destaques.data.map((imovel) => (
              <Revelar key={imovel.id}>
                <CartaoImovel imovel={imovel} />
              </Revelar>
            ))}
          </div>
        ) : (
          <p className="site-vazio">Nenhum imóvel GI em destaque no momento.</p>
        )}
        <div className="site-mais">
          <Link to="/gestao-inteligente" className="site-link">
            ver imóveis gi - gestão inteligente
          </Link>
        </div>
      </section>

      <section className="site-secao site-secao-marrom" id="tours">
        <Revelar>
          <h2 className="site-titulo">tours no youtube</h2>
          <p className="site-abertura">Conheça as casas por dentro, em vídeo, antes mesmo da visita.</p>
        </Revelar>
        <Revelar className="site-tours">
          <TourYoutube id={SITE_TOURS[0].id} titulo={SITE_TOURS[0].titulo} />
        </Revelar>
        <div className="site-mais">
          <a href={SITE_CONTATOS.youtubeUrl} target="_blank" rel="noopener noreferrer" className="site-link">
            ver o canal completo
          </a>
        </div>
      </section>

      <section className="site-secao site-secao-branca" id="sobre">
        <div className="site-sobre">
          <Revelar className="site-sobre-foto">
            <img src={fotoEscritorio.url} alt="Fachada do escritório da HR Imóveis" loading="lazy" width={1200} height={1620} />
          </Revelar>
          <Revelar>
            <h2 className="site-titulo">sobre nós</h2>
            <blockquote>Você é único e merece um atendimento exclusivo.</blockquote>
            <p>
              A HR Imóveis nasceu há 14 anos, o primeiro escritório especialista em vender imóveis de Alto Padrão em
              Sinop-MT.
            </p>
            <p>
              A HR Imóveis, de Hans Rodovalho, é especializada em imóveis de alto padrão em Sinop, Mato Grosso. O
              atendimento é personalizado, da primeira conversa à negociação.
            </p>
            <p>
              Com a Gestão Inteligente, a venda é conduzida por uma única empresa: filtragem de compradores,
              apresentação controlada e visitas qualificadas.
            </p>
            <dl className="site-numeros">
              <div>
                <dt>Sinop</dt>
                <dd>Mato Grosso</dd>
              </div>
              <div>
                <dt>Alto padrão</dt>
                <dd>especialidade</dd>
              </div>
              <div>
                <dt>{SITE_CONTATOS.creci}</dt>
                <dd>CRECI</dd>
              </div>
            </dl>
            <div className="site-mais-linha">
              <Link to="/gestao-inteligente" className="site-link">
                conheça a gestão inteligente
              </Link>
              <a href={SITE_CONTATOS.instagramUrl} target="_blank" rel="noopener noreferrer" className="site-link">
                instagram
              </a>
            </div>
          </Revelar>
        </div>
      </section>

      <section className="site-secao" id="contato">
        <Revelar>
          <h2 className="site-titulo">fale conosco</h2>
          <p className="site-abertura">Conte o que você procura. Nossa equipe responde pelo WhatsApp.</p>
        </Revelar>
        <Revelar>
          <ContatoWhatsapp mensagem="Olá! Vim pelo site da HR Imóveis e gostaria de atendimento." />
        </Revelar>
      </section>
    </>
  );
}
