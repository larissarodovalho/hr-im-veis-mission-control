import { useQuery } from "@tanstack/react-query";
import { NavLink, useSearchParams } from "@/lib/router-compat";
import { parametrosFiltrosSite } from "@/lib/siteFiltrosUrl";
import { useTituloPagina } from "@/hooks/useTituloPagina";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CartaoImovel from "@/components/site/CartaoImovel";
import GaleriasEmpreendimentos from "@/components/site/GaleriasEmpreendimentos";
import { LANCAMENTOS_SINOP, contatoLancamento, EMPREENDIMENTOS_INVISTA_FORA, contatoInvistaFora } from "@/lib/siteCondominios";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { buscarImoveisCategoria, filtrarImoveisSite, FAIXAS_VALOR_SITE, REGIOES_INVISTA_FORA, type CategoriaSite } from "@/lib/siteImoveis";
import { linkWhatsApp, SITE_MENU } from "@/lib/siteConfig";

/** Casas tem subtipos e Invista Fora tem regiões; as demais seções trocam de página pela fileira do menu. */
function abasDaCategoria(categoria: CategoriaSite) {
  if (categoria === "casas") return [{ valor: "Todos", rotulo: "todos" }, { valor: "Casa", rotulo: "casa" }, { valor: "Sobrado", rotulo: "sobrado" }, { valor: "Em obras", rotulo: "em obras" }];
  if (categoria === "invista") return [{ valor: "Todos", rotulo: "todos" }, ...REGIOES_INVISTA_FORA.map(r => ({ valor: r as string, rotulo: r.toLocaleLowerCase("pt-BR") }))];
  return [];
}

const SECOES: Record<CategoriaSite, { titulo?: string; subtitulo: string; vazio: string }> = {
  casas: { subtitulo: "Casas e sobrados em Sinop.", vazio: "Nenhuma casa disponível com os filtros selecionados." },
  apartamentos: { subtitulo: "Apartamentos em Sinop.", vazio: "Nenhum apartamento publicado no momento." },
  lotes: { titulo: "terrenos", subtitulo: "Terrenos e lotes para construir ou investir.", vazio: "Os terrenos disponíveis serão publicados aqui. Fale com a HR para saber o que temos hoje." },
  oportunidades: { subtitulo: "Imóveis com condições especiais de negociação.", vazio: "Novas oportunidades serão publicadas aqui. Fale com a HR para receber as opções em primeira mão." },
  lancamentos: { titulo: "lançamentos", subtitulo: "Lançamentos imobiliários em Sinop.", vazio: "Nenhum lançamento publicado no momento." },
  invista: { titulo: "invista fora", subtitulo: "Imóveis para investir nos Estados Unidos, em São Paulo, no Rio de Janeiro, em Santa Catarina e no Nordeste.", vazio: "Os imóveis para investir fora serão publicados aqui. Fale com a HR para saber o que temos hoje." },
  gi: { titulo: "gestão inteligente", subtitulo: "A forma mais precisa de vender um imóvel de alto padrão", vazio: "Os imóveis em Gestão Inteligente serão publicados aqui. Fale com a HR para saber o que temos hoje." },
};

export default function CategoriaImoveisPage({ categoria }: { categoria: CategoriaSite }) {
  const titulo = SECOES[categoria].titulo ?? categoria;
  useTituloPagina(titulo);
  const [params, setParams] = useSearchParams();
  const tipoUrl = params.get("tipo") ?? "Todos";
  const tipos = abasDaCategoria(categoria).map(aba => aba.valor);
  const tipo = tipos.includes(tipoUrl) ? tipoUrl : "Todos";
  const bairro = categoria === "invista" ? "" : params.get("bairro") ?? "";
  const faixaUrl = params.get("faixa") ?? "todas";
  const faixa = FAIXAS_VALOR_SITE.some(f => f.id === faixaUrl) ? faixaUrl : "todas";
  const atualizarFiltros = (changes: Parameters<typeof parametrosFiltrosSite>[1]) =>
    setParams(prev => parametrosFiltrosSite(prev, changes), { replace: true });
  const setTipo = (tipo: string) => atualizarFiltros({ tipo });
  const setBairro = (bairro: string) => atualizarFiltros({ bairro });
  const setFaixa = (faixa: string) => atualizarFiltros({ faixa });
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
  const vitrineInvista = categoria === "invista" ? EMPREENDIMENTOS_INVISTA_FORA.filter(e => tipo === "Todos" || e.regiao === tipo) : [];
  // Lançamentos e Invista Fora: a vitrine de galerias vem primeiro; filtros e lista do CRM só aparecem quando há imóvel marcado na classificação.
  const soVitrine = (categoria === "lancamentos" || vitrineInvista.length > 0) && !consulta.isError && !(consulta.data?.length);
  const imoveis = filtrarImoveisSite(consulta.data ?? [], bairro, faixaSelecionada?.minimo ?? null, faixaSelecionada?.maximo ?? null,
    categoria === "casas" ? tipo : "Todos", categoria === "invista" ? tipo : "Todos");

  return (
    <>
      <section className="site-secao site-topo-interno">
        <h1 className="site-titulo">{titulo}</h1>
        {categoria !== "invista" && <p className="site-abertura">{secao.subtitulo}</p>}
        {/* Mesmas opções do menu lateral (pedido da Larissa): cada uma abre a sua página, com todos os imóveis da classificação. */}
        {categoria !== "invista" && <nav className="mt-10 flex justify-center gap-x-8 gap-y-3 flex-wrap" aria-label="Seções de imóveis">
          {SITE_MENU.map(({ rotulo, para }) => (
            <NavLink key={para} to={para} className="site-link border-b-transparent aria-[current=page]:border-current">
              {rotulo}
            </NavLink>
          ))}
        </nav>}
        {abas.length > 0 && (
          <div className="mt-8 flex justify-center gap-6 flex-wrap" role="group" aria-label={categoria === "invista" ? "Região" : "Tipo de imóvel"}>
            {abas.map(({ valor, rotulo }) => (
              <Button key={valor} variant="link" aria-pressed={tipo === valor} onClick={() => setTipo(valor)}
                className="site-link h-auto rounded-none px-0 py-2 text-base font-extralight tracking-normal text-inherit no-underline hover:no-underline border-b-transparent aria-pressed:border-current">
                {rotulo}
              </Button>
            ))}
          </div>
        )}
        {categoria === "lancamentos" && (
          <GaleriasEmpreendimentos fotoPrincipalInteira itens={LANCAMENTOS_SINOP} contato={contatoLancamento}
            origem="Fotos e imagens ilustrativas dos empreendimentos: Athenas Empreendimentos, Raízes, Expand Construtora, PZ Empreendimentos, Maison Monet, Gran Incorporadora e Accion / Tigre Investimentos (Blend). Disponibilidade e valores sob consulta." />
        )}
        {vitrineInvista.length > 0 && (
          <GaleriasEmpreendimentos fotoPrincipalInteira itens={vitrineInvista} contato={contatoInvistaFora}
            origem="Fotos e imagens ilustrativas dos empreendimentos: Brasilincorp e Fazenda Portobello. Disponibilidade e valores sob consulta." />
        )}
        {!soVitrine && (<>
        <div className="site-filtros" role="group" aria-label="Filtros de imóveis">
          {categoria === "invista" ? (
          <div>
            {/* Invista Fora filtra por região, não por bairro (pedido da Larissa); usa o mesmo estado da fileira de regiões. */}
            <label htmlFor="regiao-filtro">região</label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger id="regiao-filtro" className="site-filtro-campo"><SelectValue /></SelectTrigger>
              <SelectContent className="site site-filtro-opcoes">
                <SelectItem value="Todos">todas as regiões</SelectItem>
                {REGIOES_INVISTA_FORA.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          ) : (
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
          )}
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
          {filtrosAtivos && <Button variant="link" className="site-link h-auto rounded-none px-0 font-extralight text-inherit justify-self-start" onClick={() => atualizarFiltros({ bairro: "", faixa: "todas", tipo: "Todos" })}>limpar filtros</Button>}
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
        ) : vitrineInvista.length ? null : (
          <div className="site-mais">
            <p className="site-abertura">{filtrosAtivos ? "Nenhum imóvel encontrado com os filtros selecionados." : secao.vazio}</p>
            <div className="site-mais">
              <a className="site-link" href={linkWhatsApp(`Olá! Gostaria de conhecer os imóveis da seção ${titulo}.`)} target="_blank" rel="noopener noreferrer">fale com a hr</a>
            </div>
          </div>
        )}
        </>)}
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <ContatoWhatsapp mensagem={`Olá! Gostaria de conhecer os imóveis da seção ${titulo}.`} />
      </section>
    </>
  );
}