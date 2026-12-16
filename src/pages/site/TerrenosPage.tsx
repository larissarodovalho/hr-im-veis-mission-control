import { useSearchParams } from "@/lib/router-compat";
import { parametrosFiltrosSite } from "@/lib/siteFiltrosUrl";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GaleriasEmpreendimentos from "@/components/site/GaleriasEmpreendimentos";
import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { CONDOMINIOS_SINOP, contatoCondominio } from "@/lib/siteCondominios";
import { useTituloPagina } from "@/hooks/useTituloPagina";

export default function TerrenosPage() {
  useTituloPagina("terrenos");
  const [params, setParams] = useSearchParams();
  const nome = params.get("empreendimento");
  const empreendimento = CONDOMINIOS_SINOP.some(item => item.nome === nome) ? nome! : "todos";
  const setEmpreendimento = (empreendimento: string) =>
    setParams(prev => parametrosFiltrosSite(prev, { empreendimento }), { replace: true });
  const terrenos = CONDOMINIOS_SINOP.filter(item => empreendimento === "todos" || item.nome === empreendimento);
  return (
    <>
      <section className="site-secao site-topo-interno">
        <h1 className="site-titulo">terrenos</h1>
        <p className="site-abertura">Condomínios e bairros planejados em Sinop e região.</p>
        <div className="site-filtros" style={{ gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 480 }} role="group" aria-label="Filtro de terrenos">
          <div>
            <label htmlFor="terreno-filtro">empreendimento</label>
            <Select value={empreendimento} onValueChange={setEmpreendimento}>
              <SelectTrigger id="terreno-filtro" className="site-filtro-campo"><SelectValue /></SelectTrigger>
              <SelectContent className="site site-filtro-opcoes">
                <SelectItem value="todos">todos os terrenos</SelectItem>
                {CONDOMINIOS_SINOP.map(item => <SelectItem key={item.nome} value={item.nome}>{item.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {empreendimento !== "todos" && <Button variant="link" className="site-link h-auto rounded-none px-0 font-extralight text-inherit justify-self-start" onClick={() => setEmpreendimento("todos")}>limpar filtro</Button>}
        </div>
        <GaleriasEmpreendimentos key={empreendimento} itens={terrenos} contato={contatoCondominio}
          origem="Fotos e imagens ilustrativas dos empreendimentos: JMD Hamoa Urbanismo, Bravante Urbanismo, Oásis da Amazônia, Bussolaro e Dilceu Dal Bosco. Disponibilidade de terrenos sob consulta." />
      </section>
      <section className="site-secao site-secao-branca" id="contato">
        <h2 className="site-titulo">fale conosco</h2>
        <ContatoWhatsapp mensagem="Olá! Gostaria de conhecer terrenos nos condomínios de Sinop." />
      </section>
    </>
  );
}