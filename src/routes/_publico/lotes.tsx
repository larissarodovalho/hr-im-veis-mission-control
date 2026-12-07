import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/lotes")({
  head: () => ({
    meta: [
      { title: "Terrenos · HR Imóveis" },
      { name: "description", content: "Lotes e terrenos à venda em Sinop, MT, com a HR Imóveis." },
      { property: "og:title", content: "Terrenos · HR Imóveis" },
      { property: "og:description", content: "Lotes e terrenos à venda em Sinop, MT, com a HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="lotes" categoria="lotes" />,
});
