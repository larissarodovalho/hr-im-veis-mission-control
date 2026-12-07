import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/apartamentos")({
  head: () => ({
    meta: [
      { title: "Apartamentos · HR Imóveis" },
      { name: "description", content: "Apartamentos de alto padrão à venda em Sinop, MT, com a HR Imóveis." },
      { property: "og:title", content: "Apartamentos · HR Imóveis" },
      { property: "og:description", content: "Apartamentos de alto padrão à venda em Sinop, MT, com a HR Imóveis." },
    ],
  }),
  component: () => <CategoriaImoveisPage key="apartamentos" categoria="apartamentos" />,
});
