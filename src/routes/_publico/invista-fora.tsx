import { createFileRoute } from "@tanstack/react-router";
import { validarFiltrosSite } from "@/lib/siteFiltrosUrl";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

const descricao = "Imóveis para investir nos Estados Unidos, em São Paulo, no Rio de Janeiro, em Santa Catarina e no Nordeste, com a HR Imóveis.";

export const Route = createFileRoute("/_publico/invista-fora")({
  validateSearch: validarFiltrosSite,
  head: () => ({
    meta: [
      { title: "Invista Fora · HR Imóveis" },
      { name: "description", content: descricao },
      { property: "og:title", content: "Invista Fora · HR Imóveis" },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="invista" categoria="invista" />,
});
