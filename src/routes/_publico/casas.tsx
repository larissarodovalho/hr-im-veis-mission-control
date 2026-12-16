import { createFileRoute } from "@tanstack/react-router";
import { validarFiltrosSite } from "@/lib/siteFiltrosUrl";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/casas")({
  validateSearch: validarFiltrosSite,
  head: () => ({
    meta: [
      { title: "Casas · HR Imóveis" },
      { name: "description", content: "Casas de alto padrão à venda em Sinop, MT, com atendimento personalizado da HR Imóveis." },
      { property: "og:title", content: "Casas · HR Imóveis" },
      { property: "og:description", content: "Casas de alto padrão à venda em Sinop, MT, com atendimento personalizado da HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="casas" categoria="casas" />,
});
