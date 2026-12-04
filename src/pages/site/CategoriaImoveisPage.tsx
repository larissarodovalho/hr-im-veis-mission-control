import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CartaoImovel from "@/components/site/CartaoImovel";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { ABA_GI, ABA_OPORTUNIDADES, buscarImoveisCategoria, filtrarImoveisSite, FAIXAS_VALOR_SITE, type CategoriaSite } from "@/lib/siteImoveis";
import { linkWhatsApp } from "@/lib/siteConfig";

/** As abas de Oportunidades e GI aparecem em todas as categorias (pedido da Larissa), menos na página da própria classificação. */
function abasDaCategoria(categoria: CategoriaSite) {
  return [
    { valor: "Todos", rotulo: "todos" },
    ...(categoria === "casas" ? [{ valor: "Casa", rotulo: "casa" }, { valor: "Sobrado", rotulo: "sobrado" }] : []),
    ...(categoria === "oportunidades" ? [] : [{ valor: ABA_OPORTUNIDADES, rotulo: "oportunidades" }]),
    ...(categoria === "gi" ? [] : [{ valor: ABA_GI, rotulo: "gi - gestão inteligente" }]),
  ];
}

const SECOES: Record<CategoriaSite, { titulo?: string; subtitulo: string; vazio: string }> = {
  casas: { subtitulo: "Casas e sobrados em Sinop.", vazio: "Nenhuma casa disponível com os filtros selecionados." },
  apartamentos: { subtitulo: "Apartamentos em Sinop.", vazio: "Nenhum apartamento publicado no momento." },
  lotes: { subtitulo: "Lotes para construir ou investir.", vazio: "Os lotes disponíveis serão publicados aqui. Fale com a HR para saber o que temos hoje." },
  oportunidades: { subtitulo: "Imóveis com condições especiais de negociação.", vazio: "Novas oportunidades serão publicadas aqui. Fale com a HR para receber as opções em primeira mão." },
  lancamentos: { titulo: "lançamentos", subtitulo: "Lançamentos imobiliários.", vazio: "Nenhum lançamento publicado no momento." },
  gi: { titulo: "gestão inteligente", subtitulo: "A forma mais precisa de vender um imóvel de alto padrão", vazio: "Os imóveis em Gestão Inteligente serão publicados aqui. Fale com a HR para saber o que temos hoje." },
};

export default function CategoriaImoveisPage({ categoria }: { categoria: CategoriaSite }) {
  const titulo = SECOES[categoria].titulo ?? categoria;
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
  const abas = abasDaCategoria(categoria);
  const bairros = [...new Set((consulta.data ?? []).map(i => i.bairro?.trim()).filter((b): b is string => Boolean(b)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const faixaSelecionada = FAIXAS_VALOR_SITE.find(f => f.id === faixa);
  const filtrosAtivos = Boolean(bairro || faixa !== "todas" || tipo !== "Todos");
  const imoveis = filtrarImoveisSite(consulta.data ?? [], bairro, faixaSelecionada?.minimo ?? null, faixaSelecionada?.maximo ?? null, abas.length ? tipo : "Todos");

  return (
    <>
      <section className="site-secao site-topo-interno">
        <h1 className="site-titulo">{titulo}</h1>
        <p className="site-abertura">{secao.subtitulo}</p>
        {abas.length > 0 && (
          <div className="mt-10 flex justify-center gap-6 flex-wrap" role="group" aria-label="Tipo de imóvel">
            {abas.map(({ valor, rotulo }) => (
              <Button key={valor} variant="link" aria-pressed={tipo === valor} onClick={() => setTipo(valor)}
                className="site-link h-auto rounded-none px-0 py-2 font-extralight tracking-normal text-inherit no-underline hover:no-underline border-b-transparent aria-pressed:border-current">
                {rotulo}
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