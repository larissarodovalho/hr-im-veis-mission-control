import { createFileRoute } from "@tanstack/react-router";
import BuscaPage from "@/pages/site/BuscaPage";

export const Route = createFileRoute("/_publico/busca")({
  head: () => ({
    meta: [
      { title: "Busca de imóveis · HR Imóveis" },
      { name: "description", content: "Busque imóveis da HR Imóveis em Sinop, MT, descrevendo o que você procura." },
      { property: "og:title", content: "Busca de imóveis · HR Imóveis" },
      { property: "og:description", content: "Busque imóveis da HR Imóveis em Sinop, MT, descrevendo o que você procura." },
    ],
  }),
  component: BuscaPage,
});
