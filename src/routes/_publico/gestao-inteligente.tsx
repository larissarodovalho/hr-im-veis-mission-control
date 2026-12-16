import { createFileRoute } from "@tanstack/react-router";
import { validarFiltrosSite } from "@/lib/siteFiltrosUrl";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/gestao-inteligente")({
  validateSearch: validarFiltrosSite,
  head: () => ({
    meta: [
      { title: "GI - Gestão Inteligente · HR Imóveis" },
      { name: "description", content: "Imóveis da GI - Gestão Inteligente da HR Imóveis em Sinop, MT." },
      { property: "og:title", content: "GI - Gestão Inteligente · HR Imóveis" },
      { property: "og:description", content: "Imóveis da GI - Gestão Inteligente da HR Imóveis em Sinop, MT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="gi" categoria="gi" />,
});
