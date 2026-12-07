import { createFileRoute } from "@tanstack/react-router";
import PaginaSecao from "@/pages/site/PaginaSecao";

export const Route = createFileRoute("/_publico/venda-conosco")({
  head: () => ({
    meta: [
      { title: "Venda conosco · HR Imóveis" },
      { name: "description", content: "Venda seu imóvel de alto padrão em Sinop, MT, com a HR Imóveis." },
      { property: "og:title", content: "Venda conosco · HR Imóveis" },
      { property: "og:description", content: "Venda seu imóvel de alto padrão em Sinop, MT, com a HR Imóveis." },
    ],
  }),
  component: () => (
    <PaginaSecao
      titulo="venda conosco"
      subtitulo="Um imóvel de alto padrão não se vende pela quantidade de visitas, e sim pela qualidade de cada uma delas."
      mensagemWhatsapp="Olá! Gostaria de vender meu imóvel com a HR Imóveis."
    />
  ),
});
