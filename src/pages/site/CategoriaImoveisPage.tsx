import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import { Button } from "@/components/ui/button";
import CartaoImovel from "@/components/site/CartaoImovel";
import FormularioContato from "@/components/site/FormularioContato";
import { buscarImoveisCategoria, type CategoriaSite } from "@/lib/siteImoveis";
import { linkWhatsApp } from "@/lib/siteConfig";

const SECOES: Record<CategoriaSite, { subtitulo: string; vazio: string }> = {
  casas: { subtitulo: "Casas e sobrados em Sinop.", vazio: "Nenhuma casa disponível com os filtros selecionados." },
  apartamentos: { subtitulo: "Apartamentos em Sinop.", vazio: "Nenhum apartamento publicado no momento." },
  lotes: { subtitulo: "Lotes para construir ou investir.", vazio: "Os lotes disponíveis serão publicados aqui. Fale com a HR para saber o que temos hoje." },
  oportunidades: { subtitulo: "Imóveis com condições especiais de negociação.", vazio: "Novas oportunidades serão publicadas aqui. Fale com a HR para receber as opções em primeira mão." },
  lancamentos: { subtitulo: "Lançamentos imobiliários.", vazio: "Nenhum lançamento publicado no momento." },
};

export default function CategoriaImoveisPage({ categoria }: { categoria: CategoriaSite }) {
  const titulo = categoria === "lancamentos" ? "lançamentos" : categoria;
  useTituloPagina(titulo);
  const [tipo, setTipo] = useState("Todos");
  const consulta = useQuery({
    queryKey: ["site-imoveis-categoria", categoria],
    queryFn: () => buscarImoveisCategoria(categoria),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const secao = SECOES[categoria];
  const imoveis = (consulta.data ?? []).filter(imovel => categoria !== "casas" || tipo === "Todos" || imovel.tipo === tipo);

  return (
    <>
      <section className="site-secao site-topo-interno">
        <h1 className="site-titulo">{titulo}</h1>
        <p className="site-abertura">{secao.subtitulo}</p>
        {categoria === "casas" && (
          <div className="mt-10 flex justify-center gap-6 flex-wrap" role="group" aria-label="Tipo de casa">
            {["Todos", "Casa", "Sobrado"].map(opcao => (
              <Button key={opcao} variant="link" aria-pressed={tipo === opcao} onClick={() => setTipo(opcao)}
                className="site-link h-auto rounded-none px-0 py-2 font-extralight tracking-normal text-inherit no-underline hover:no-underline border-b-transparent aria-pressed:border-current">
                {opcao.toLowerCase()}
              </Button>
            ))}
          </div>
        )}
        {consulta.isError ? (
          <div className="site-mais" role="alert">
            <p>Não foi possível carregar os imóveis agora.</p>
            <Button variant="link" className="site-link h-auto rounded-none px-0 font-extralight text-inherit" onClick={() => consulta.refetch()}>tentar novamente</Button>
          </div>
        ) : consulta.isLoading ? (
          <div className="site-grade" aria-busy="true" aria-label="Carregando imóveis">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="site-card-foto" />)}
          </div>
        ) : imoveis.length ? (
          <div className="site-grade">
            {imoveis.map(imovel => <CartaoImovel key={imovel.id} imovel={imovel} />)}
          </div>
        ) : (
          <div className="site-mais">
            <p className="site-abertura">{secao.vazio}</p>
            <div className="site-mais">
              <a className="site-link" href={linkWhatsApp(`Olá! Gostaria de conhecer os imóveis da seção ${titulo}.`)} target="_blank" rel="noopener noreferrer">fale com a hr</a>
            </div>
          </div>
        )}
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <FormularioContato pagina={categoria} />
      </section>
    </>
  );
}