import { createFileRoute } from "@tanstack/react-router";
import CapturaPage from "@/pages/CapturaPage";

export const Route = createFileRoute("/captura")({
  head: () => ({
    meta: [
      { title: "Fale com a HR Imóveis · HR Imóveis" },
      { name: "description", content: "Deixe seu contato e receba atendimento personalizado da HR Imóveis em Sinop, MT." },
      { property: "og:title", content: "Fale com a HR Imóveis · HR Imóveis" },
      { property: "og:description", content: "Deixe seu contato e receba atendimento personalizado da HR Imóveis em Sinop, MT." },
    ],
  }),
  component: CapturaPage,
});
