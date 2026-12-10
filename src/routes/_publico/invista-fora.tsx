import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

const descricao = "Imóveis para investir nos Estados Unidos, em São Paulo, no Rio de Janeiro, em Santa Catarina e no Nordeste, com a HR Imóveis.";

export const Route = createFileRoute("/_publico/invista-fora")({
  head: () => ({
    meta: [
      { title: "Invista Fora · HR Imóveis" },
      { name: "description", content: descricao },
      { property: "og:title", content: "Invista Fora · HR Imóveis" },
      { property: "og:description", content: descricao },
    ],
  }),
  component: () => <CategoriaImoveisPage key="invista" categoria="invista" />,
});
