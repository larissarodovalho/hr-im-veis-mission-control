import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CartaoImovel from "@/components/site/CartaoImovel";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { buscarImoveisCategoria, filtrarImoveisSite, FAIXAS_VALOR_SITE, type CategoriaSite } from "@/lib/siteImoveis";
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
  const [bairro, setBairro] = useState("");
  const [faixa, setFaixa] = useState("todas");
  const consulta = useQuery({
    queryKey: ["site-imoveis-categoria", categoria],
    queryFn: () => buscarImoveisCategoria(categoria),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const secao = SECOES[categoria];
  const bairros = [...new Set((consulta.data ?? []).map(i => i.bairro?.trim()).filter((b): b is string => Boolean(b)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const faixaSelecionada = FAIXAS_VALOR_SITE.find(f => f.id === faixa);
  const filtrosAtivos = Boolean(bairro || faixa !== "todas" || tipo !== "Todos");
  const imoveis = filtrarImoveisSite(consulta.data ?? [], bairro, faixaSelecionada?.minimo ?? null, faixaSelecionada?.maximo ?? null, categoria === "casas" ? tipo : "Todos");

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
        <div className="site-filtros" role="group" aria-label="Filtros de imóveis">
          <div>
            <label htmlFor="bairro-filtro">bairro</label>
            <Select value={bairro || "todos"} onValueChange={v => setBairro(v === "todos" ? "" : v)}>
              <SelectTrigger id="bairro-filtro" className="site-filtro-campo"><SelectValue /></SelectTrigger>
              <SelectContent className="site site-filtro-opcoes">
                <SelectItem value="todos">todos os bairros</SelectItem>
                {bairros.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="faixa-valor">valor</label>
            <Select value={faixa} onValueChange={setFaixa}>
              <SelectTrigger id="faixa-valor" className="site-filtro-campo"><SelectValue /></SelectTrigger>
              <SelectContent className="site site-filtro-opcoes">
                <SelectItem value="todas">todos os valores</SelectItem>
                {FAIXAS_VALOR_SITE.map(f => <SelectItem key={f.id} value={f.id}>{f.rotulo}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {filtrosAtivos && <Button variant="link" className="site-link h-auto rounded-none px-0 font-extralight text-inherit justify-self-start" onClick={() => { setBairro(""); setFaixa("todas"); setTipo("Todos"); }}>limpar filtros</Button>}
        </div>
        {!consulta.isLoading && !consulta.isError && <p className="site-abertura mt-6" role="status">{imoveis.length} {imoveis.length === 1 ? "imóvel encontrado" : "imóveis encontrados"}</p>}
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
            <p className="site-abertura">{filtrosAtivos ? "Nenhum imóvel encontrado com os filtros selecionados." : secao.vazio}</p>
            <div className="site-mais">
              <a className="site-link" href={linkWhatsApp(`Olá! Gostaria de conhecer os imóveis da seção ${titulo}.`)} target="_blank" rel="noopener noreferrer">fale com a hr</a>
            </div>
          </div>
        )}
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <ContatoWhatsapp mensagem={`Olá! Gostaria de conhecer os imóveis da seção ${titulo}.`} />
      </section>
    </>
  );
}