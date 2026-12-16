import { createFileRoute } from "@tanstack/react-router";
import { validarFiltrosSite } from "@/lib/siteFiltrosUrl";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/apartamentos")({
  validateSearch: validarFiltrosSite,
  head: () => ({
    meta: [
      { title: "Apartamentos · HR Imóveis" },
      { name: "description", content: "Apartamentos de alto padrão à venda em Sinop, MT, com a HR Imóveis." },
      { property: "og:title", content: "Apartamentos · HR Imóveis" },
      { property: "og:description", content: "Apartamentos de alto padrão à venda em Sinop, MT, com a HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="apartamentos" categoria="apartamentos" />,
});
