import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/casas")({
  head: () => ({
    meta: [
      { title: "Casas · HR Imóveis" },
      { name: "description", content: "Casas de alto padrão à venda em Sinop, MT, com atendimento personalizado da HR Imóveis." },
      { property: "og:title", content: "Casas · HR Imóveis" },
      { property: "og:description", content: "Casas de alto padrão à venda em Sinop, MT, com atendimento personalizado da HR Imóveis." },
    ],
  }),
  component: () => <CategoriaImoveisPage key="casas" categoria="casas" />,
});
