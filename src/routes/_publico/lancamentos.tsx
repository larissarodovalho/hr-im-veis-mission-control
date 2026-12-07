import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/lancamentos")({
  head: () => ({
    meta: [
      { title: "Lançamentos · HR Imóveis" },
      { name: "description", content: "Lançamentos imobiliários em Sinop, MT, apresentados pela HR Imóveis." },
      { property: "og:title", content: "Lançamentos · HR Imóveis" },
      { property: "og:description", content: "Lançamentos imobiliários em Sinop, MT, apresentados pela HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="lancamentos" categoria="lancamentos" />,
});
