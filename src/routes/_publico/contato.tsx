import { createFileRoute } from "@tanstack/react-router";
import ContatoPage from "@/pages/site/ContatoPage";

export const Route = createFileRoute("/_publico/contato")({
  head: () => ({
    meta: [
      { title: "Contato · HR Imóveis" },
      { name: "description", content: "Fale com a HR Imóveis pelo WhatsApp e receba atendimento personalizado." },
      { property: "og:title", content: "Contato · HR Imóveis" },
      { property: "og:description", content: "Fale com a HR Imóveis pelo WhatsApp e receba atendimento personalizado." },
    ],
  }),
  component: ContatoPage,
});
