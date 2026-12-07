import { createFileRoute } from "@tanstack/react-router";
import HomePage from "@/pages/site/HomePage";

export const Route = createFileRoute("/_publico/")({
  head: () => ({ meta: [
    { title: "HR Imóveis · Alto padrão em Sinop, MT" },
    { name: "description", content: "Conheça os imóveis da HR Imóveis em Sinop, MT, e a seleção GI - Gestão Inteligente." },
    { property: "og:title", content: "HR Imóveis · Alto padrão em Sinop, MT" },
    { property: "og:description", content: "Imóveis de alto padrão e GI - Gestão Inteligente em Sinop, MT." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HomePage,
});
