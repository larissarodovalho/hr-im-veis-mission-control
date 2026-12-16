import { createFileRoute } from "@tanstack/react-router";
import { validarFiltrosSite } from "@/lib/siteFiltrosUrl";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/oportunidades")({
  validateSearch: validarFiltrosSite,
  head: () => ({
    meta: [
      { title: "Oportunidades · HR Imóveis" },
      { name: "description", content: "Oportunidades selecionadas de imóveis em Sinop, MT, pela HR Imóveis." },
      { property: "og:title", content: "Oportunidades · HR Imóveis" },
      { property: "og:description", content: "Oportunidades selecionadas de imóveis em Sinop, MT, pela HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <CategoriaImoveisPage key="oportunidades" categoria="oportunidades" />,
});
