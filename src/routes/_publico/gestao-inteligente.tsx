import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/gestao-inteligente")({
  head: () => ({
    meta: [
      { title: "GI - Gestão Inteligente · HR Imóveis" },
      { name: "description", content: "Imóveis da GI - Gestão Inteligente da HR Imóveis em Sinop, MT." },
      { property: "og:title", content: "GI - Gestão Inteligente · HR Imóveis" },
      { property: "og:description", content: "Imóveis da GI - Gestão Inteligente da HR Imóveis em Sinop, MT." },
    ],
  }),
  component: () => <CategoriaImoveisPage key="gi" categoria="gi" />,
});
