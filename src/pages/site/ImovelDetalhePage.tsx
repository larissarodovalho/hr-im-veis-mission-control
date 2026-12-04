import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import FormularioContato from "@/components/site/FormularioContato";
import FotosAmpliadas from "@/components/site/FotosAmpliadas";
import Revelar from "@/components/site/Revelar";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import { imagemOtimizada, srcSetOtimizado, IMG_GALERIA, IMG_HERO } from "@/lib/imagemOtimizada";
import { linkWhatsApp } from "@/lib/siteConfig";
import { buscarImovel, fichaImovel, localImovel, precoImovel, type ImovelSiteDetalhe } from "@/lib/siteImoveis";

const FOTOS_NA_CAPA = 3;
const TROCA_DA_CAPA_MS = 6000;

/** Página de um imóvel do CRM: capa, apresentação, diferenciais, galeria e contato. */
export default function ImovelDetalhePage({ inicial }: { inicial?: ImovelSiteDetalhe | null | undefined }) {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [fotoCapa, setFotoCapa] = useState(0);
  const [ampliada, setAmpliada] = useState<number | null>(null);

  const consulta = useQuery({
    queryKey: ["site", "imovel", id],
    queryFn: () => buscarImovel(id!),
    enabled: Boolean(id),
    // O servidor já entrega o imóvel; a consulta só confirma os dados em seguida.
    ...(inicial && inicial.id === id ? { initialData: inicial } : {}),
  });
  const imovel = consulta.data ?? null;

  // Alterou no CRM, atualiza aqui.
  useEffect(() => {
    if (!id) return;
    const canal = supabase
      .channel(`imovel-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "imoveis", filter: `id=eq.${id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["site", "imovel", id] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [id, queryClient]);

  const fotos = imovel?.fotos?.filter(Boolean) ?? [];
  const fotosCapa = fotos.slice(0, FOTOS_NA_CAPA);
  const totalCapa = fotosCapa.length;

  useEffect(() => {
    setFotoCapa(0);
  }, [id]);

  // A capa troca sozinha a cada 6s; para enquanto uma foto está ampliada ou se o visitante pediu menos movimento.
  useEffect(() => {
    if (totalCapa < 2 || ampliada !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setFotoCapa((i) => (i + 1) % totalCapa), TROCA_DA_CAPA_MS);
    return () => window.clearInterval(t);
  }, [totalCapa, ampliada, fotoCapa]);

  const fecharAmpliada = useCallback(() => setAmpliada(null), []);

  const nome = imovel?.titulo?.trim() || imovel?.tipo || "imóvel";
  useTituloPagina(nome);

  if (consulta.isLoading) {
    return <section className="site-capa" aria-busy="true" aria-label="carregando imóvel" />;
  }

  if (!imovel) {
    return (
      <section className="site-secao site-topo-interno min-h-[70vh]">
        <h1 className="site-titulo">{consulta.isError ? "não foi possível abrir o imóvel" : "imóvel não encontrado"}</h1>
        <p className="site-abertura">
          {consulta.isError
            ? "Tente novamente em instantes."
            : "Ele pode ter sido vendido ou retirado do site."}
        </p>
        <div className="site-mais">
          <Link to="/" className="site-link">
            voltar ao início
          </Link>
        </div>
      </section>
    );
  }

  const local = localImovel(imovel);
  const ficha = fichaImovel(imovel);
  const caracteristicas = (imovel.caracteristicas ?? []).filter(Boolean);
  const referencia = [imovel.codigo, imovel.tipo].filter(Boolean).join(" · ");
  const identificacao = imovel.codigo ? `${imovel.codigo} · ${nome}` : nome;

  return (
    <>
      <section className="site-capa site-capa-imovel" aria-label={`fotos de ${nome}`}>
        {fotosCapa.map((foto, i) => (
          <img
            key={foto}
            className="site-capa-foto"
            data-ativa={i === fotoCapa}
            src={imagemOtimizada(foto, IMG_HERO)}
            srcSet={srcSetOtimizado(foto, [1280, 1920, 2500])}
            sizes="100vw"
            alt={i === fotoCapa ? `${nome}, foto ${i + 1}` : ""}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        ))}
        {totalCapa > 1 && (
          <>
            <button
              type="button"
              className="site-seta site-seta-anterior"
              onClick={() => setFotoCapa((i) => (i - 1 + totalCapa) % totalCapa)}
              aria-label="Foto anterior"
            />
            <button
              type="button"
              className="site-seta site-seta-proxima"
              onClick={() => setFotoCapa((i) => (i + 1) % totalCapa)}
              aria-label="Próxima foto"
            />
          </>
        )}
        <div className="site-capa-texto">
          <h1>{nome}</h1>
          {local && <p>{local}</p>}
        </div>
      </section>

      <section className="site-secao site-secao-branca" id="apresentacao">
        <div className="site-apresentacao">
          <Revelar>
            <h2>{nome}</h2>
            {referencia && <p className="site-apresentacao-meta">{referencia}</p>}
            <p className="site-apresentacao-preco">{precoImovel(imovel.valor)}</p>
            <div className="site-mais-linha">
              <a href="#contato" className="site-link">
                tenho interesse
              </a>
              <a
                href={linkWhatsApp(`Olá! Tenho interesse no imóvel ${identificacao}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="site-link"
              >
                chamar no whatsapp
              </a>
            </div>
          </Revelar>
          <Revelar>
            {imovel.descricao?.trim() && <p className="site-descricao">{imovel.descricao.trim()}</p>}
            {ficha.length > 0 && (
              <dl className="site-ficha">
                {ficha.map((item) => (
                  <div key={item.rotulo}>
                    <dt>{item.valor}</dt>
                    <dd>{item.rotulo}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Revelar>
        </div>
      </section>

      {caracteristicas.length > 0 && (
        <section className="site-secao" id="diferenciais">
          <Revelar>
            <h2 className="site-titulo">diferenciais</h2>
          </Revelar>
          <Revelar>
            <ul className="site-lista">
              {caracteristicas.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Revelar>
        </section>
      )}

      {fotos.length > 0 && (
        <section className="site-secao site-secao-branca" id="galeria">
          <Revelar>
            <h2 className="site-titulo">galeria</h2>
          </Revelar>
          <div className="site-galeria">
            {fotos.map((foto, i) => (
              <Revelar key={foto}>
                <button type="button" onClick={() => setAmpliada(i)} aria-label={`Ampliar foto ${i + 1} de ${fotos.length}`}>
                  <img src={imagemOtimizada(foto, IMG_GALERIA)} alt={`${nome}, foto ${i + 1}`} loading="lazy" decoding="async" />
                </button>
              </Revelar>
            ))}
          </div>
        </section>
      )}

      <section className="site-secao" id="contato">
        <Revelar>
          <h2 className="site-titulo">fale conosco</h2>
          <p className="site-abertura">Tem interesse neste imóvel? Deixe seu contato e nossa equipe fala com você.</p>
        </Revelar>
        <Revelar>
          <FormularioContato pagina={`imóvel ${identificacao}`} />
        </Revelar>
      </section>

      {ampliada !== null && (
        <FotosAmpliadas
          fotos={fotos}
          indice={ampliada}
          descricao={nome}
          aoMudar={setAmpliada}
          aoFechar={fecharAmpliada}
        />
      )}
    </>
  );
}
