import ContatoWhatsapp from "@/components/site/ContatoWhatsapp";
import { useTituloPagina } from "@/hooks/useTituloPagina";

interface Props {
  titulo: string;
  subtitulo?: string;
  /** Quando informada, mostra "chamar no whatsapp" logo abaixo da frase, com esta mensagem já escrita. */
  mensagemWhatsapp?: string;
}

/** Página-base de uma seção do site: título e subtítulo. O conteúdo entra nas próximas etapas. */
export default function PaginaSecao({ titulo, subtitulo, mensagemWhatsapp }: Props) {
  useTituloPagina(titulo);

  return (
    <section className="site-secao site-topo-interno min-h-[70vh]">
      <h1 className="site-titulo">{titulo}</h1>
      {subtitulo && <p className="site-abertura">{subtitulo}</p>}
      {mensagemWhatsapp && <ContatoWhatsapp mensagem={mensagemWhatsapp} />}
    </section>
  );
}
