import { createFileRoute } from "@tanstack/react-router";
import ImovelDetalhePage from "@/pages/site/ImovelDetalhePage";
import { SITE_ORIGEM, carregarImovelPublico, previaImovel } from "@/lib/siteImovelPrevia";

// O imóvel é lido antes de a página sair do servidor, para o link enviado
// (WhatsApp, redes sociais) mostrar o nome e a foto de capa do próprio imóvel.
export const Route = createFileRoute("/_publico/imovel/$id")({
  loader: ({ params }) => carregarImovelPublico(params.id),
  head: ({ loaderData, params }) => {
    const url = `${SITE_ORIGEM}/imovel/${params.id}`;
    if (!loaderData) {
      return { meta: [
        { title: "Imóvel não encontrado · HR Imóveis" },
        { name: "description", content: "Este imóvel não está disponível no site da HR Imóveis." },
        { property: "og:title", content: "Imóvel não encontrado · HR Imóveis" },
        { property: "og:description", content: "Consulte os imóveis disponíveis com a HR Imóveis." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ], links: [{ rel: "canonical", href: url }] };
    }
    const previa = previaImovel(loaderData);
    return {
      meta: [
        { title: previa.titulo },
        { name: "description", content: previa.descricao },
        { property: "og:title", content: previa.titulo },
        { property: "og:description", content: previa.descricao },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: previa.titulo },
        { name: "twitter:description", content: previa.descricao },
        ...(previa.imagem
          ? [
              { property: "og:image", content: previa.imagem },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { name: "twitter:image", content: previa.imagem },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ImovelDetalhePage,
});
