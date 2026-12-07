import { createFileRoute } from "@tanstack/react-router";
import LinkImovelPublico from "@/pages/LinkImovelPublico";
import { buscarPreviaLink } from "@/lib/previaLink.functions";

const DESCRICAO = "Seleção exclusiva da HR Imóveis. Abra para ver fotos e detalhes.";

// Link temporário de imóvel: a prévia (WhatsApp, redes sociais) mostra a foto de capa
// do imóvel; o conteúdo continua sendo carregado só no navegador de quem abre.
export const Route = createFileRoute("/l/$token")({
  loader: ({ params }) => (import.meta.env.SSR ? buscarPreviaLink({ data: { token: params.token } }) : null),
  head: ({ loaderData }) => {
    const titulo = loaderData?.titulo ?? "Imóvel selecionado para você · HR Imóveis";
    return {
      meta: [
        { title: titulo },
        { name: "description", content: DESCRICAO },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: titulo },
        { property: "og:description", content: DESCRICAO },
        { name: "twitter:title", content: titulo },
        { name: "twitter:description", content: DESCRICAO },
        ...(loaderData?.imagem
          ? [
              { property: "og:image", content: loaderData.imagem },
              { name: "twitter:image", content: loaderData.imagem },
            ]
          : []),
      ],
    };
  },
  component: LinkImovelPublico,
});
