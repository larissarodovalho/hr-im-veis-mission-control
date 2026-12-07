import { createFileRoute } from "@tanstack/react-router";
import TerrenosPage from "@/pages/site/TerrenosPage";

export const Route = createFileRoute("/_publico/lotes")({
  head: () => ({
    meta: [
      { title: "Terrenos · HR Imóveis" },
      { name: "description", content: "Conheça os condomínios e bairros planejados entregues em Sinop, MT. Consulte terrenos com a HR Imóveis." },
      { property: "og:title", content: "Terrenos · HR Imóveis" },
      { property: "og:description", content: "Conheça os condomínios e bairros planejados entregues em Sinop, MT. Consulte terrenos com a HR Imóveis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TerrenosPage,
});
