import { createFileRoute } from "@tanstack/react-router";
import SobrePage from "@/pages/site/SobrePage";

export const Route = createFileRoute("/_publico/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre · HR Imóveis" },
      { name: "description", content: "Conheça a HR Imóveis, de Hans Rodovalho, especializada em imóveis de alto padrão em Sinop, MT." },
      { property: "og:title", content: "Sobre · HR Imóveis" },
      { property: "og:description", content: "Conheça a HR Imóveis, de Hans Rodovalho, especializada em imóveis de alto padrão em Sinop, MT." },
    ],
  }),
  component: SobrePage,
});
