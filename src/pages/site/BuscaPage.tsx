import { Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import CampoBusca from "@/components/site/CampoBusca";
import CartaoImovel from "@/components/site/CartaoImovel";
import { linkWhatsApp } from "@/lib/siteConfig";
import {
  BUSCA_TAMANHO_MAXIMO, buscarImoveisBusca, codigoDaBusca, filtrarBusca, interpretarBusca, resumoFiltros, temCriterios,
} from "@/lib/siteBusca";

/** Resultados da busca do site: o texto digitado vira filtros sobre os imóveis publicados. */
export default function BuscaPage() {
  useTituloPagina("busca");
  const [params] = useSearchParams();
  const texto = (params.get("q") ?? "").trim().slice(0, BUSCA_TAMANHO_MAXIMO);
  const codigo = codigoDaBusca(texto);

  const imoveis = useQuery({ queryKey: ["site-busca-imoveis"], queryFn: buscarImoveisBusca, staleTime: 60_000 });
  const leitura = useQuery({
    queryKey: ["site-busca-leitura", texto.toLowerCase()],
    queryFn: () => interpretarBusca(texto),
    enabled: texto.length >= 2 && !codigo,
    staleTime: 10 * 60_000,
    retry: false,
  });

  const porCodigo = codigo ? imoveis.data?.find(i => i.codigo?.trim().toUpperCase() === codigo) : undefined;
  if (porCodigo) return <Navigate to={`/imovel/${porCodigo.id}`} replace />;

  const carregando = imoveis.isLoading || (!codigo && texto.length >= 2 && leitura.isLoading);
  const filtros = leitura.data;
  const entendida = Boolean(filtros && temCriterios(filtros));
  const resultados = filtros && entendida && imoveis.data ? filtrarBusca(imoveis.data, filtros) : [];
  const resumo = filtros && entendida ? resumoFiltros(filtros) : "";
  const mensagemWhatsapp = `Olá! Procurei por "${texto}" no site da HR Imóveis e gostaria de ajuda para encontrar um imóvel.`;

  return (
    <section className="site-secao site-topo-interno">
      <h1 className="site-titulo">busca</h1>
      <CampoBusca key={texto} id="busca-pagina" inicial={texto} className="site-busca-pagina" />
      {texto.length < 2 ? (
        <p className="site-abertura">Escreva o que procura, como "casa com 3 quartos", um bairro ou o código do imóvel.</p>
      ) : imoveis.isError ? (
        <div className="site-mais" role="alert">
          <p>Não foi possível carregar os imóveis agora.</p>
          <button type="button" className="site-link" onClick={() => imoveis.refetch()}>tentar novamente</button>
        </div>
      ) : carregando ? (
        <>
          <p className="site-abertura" role="status">buscando imóveis</p>
          <div className="site-grade" aria-busy="true" aria-label="Carregando imóveis">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="site-card-foto" />)}
          </div>
        </>
      ) : resultados.length ? (
        <>
          <p className="site-abertura" role="status">
            {resultados.length} {resultados.length === 1 ? "imóvel encontrado" : "imóveis encontrados"}
          </p>
          {resumo && <p className="site-busca-resumo">{resumo}</p>}
          <div className="site-grade">
            {resultados.map(imovel => <CartaoImovel key={imovel.id} imovel={imovel} />)}
          </div>
        </>
      ) : (
        <div className="site-mais">
          <p className="site-abertura" role="status">
            {codigo ? `Nenhum imóvel disponível com o código ${codigo}.`
              : entendida ? "Nenhum imóvel encontrado para esta busca."
              : "Não entendemos a busca. Tente com outras palavras, como o tipo do imóvel, o bairro ou o número de quartos."}
          </p>
          {resumo && <p className="site-busca-resumo">{resumo}</p>}
          <div className="site-mais">
            <a className="site-link" href={linkWhatsApp(mensagemWhatsapp)} target="_blank" rel="noopener noreferrer">chamar no whatsapp</a>
          </div>
        </div>
      )}
    </section>
  );
}
