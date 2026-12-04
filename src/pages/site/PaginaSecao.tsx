import { useTituloPagina } from "@/hooks/useTituloPagina";

interface Props {
  titulo: string;
  subtitulo?: string | undefined;
}

/** Página-base de uma seção do site: título e subtítulo. O conteúdo entra nas próximas etapas. */
export default function PaginaSecao({ titulo, subtitulo }: Props) {
  useTituloPagina(titulo);

  return (
    <section className="site-secao site-topo-interno min-h-[70vh]">
      <h1 className="site-titulo">{titulo}</h1>
      {subtitulo && <p className="site-abertura">{subtitulo}</p>}
    </section>
  );
}
