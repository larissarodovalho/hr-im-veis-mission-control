import { createFileRoute } from "@tanstack/react-router";
import ImoveisPage from "@/pages/site/ImoveisPage";

export const Route = createFileRoute("/_publico/imoveis")({
  head: () => ({
    meta: [
      { title: "Imóveis · HR Imóveis" },
      { name: "description", content: "Todos os imóveis disponíveis na HR Imóveis em Sinop, MT." },
      { property: "og:title", content: "Imóveis · HR Imóveis" },
      { property: "og:description", content: "Todos os imóveis disponíveis na HR Imóveis em Sinop, MT." },
    ],
  }),
  component: ImoveisPage,
});
