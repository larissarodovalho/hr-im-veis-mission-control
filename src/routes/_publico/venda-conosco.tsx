import { createFileRoute } from "@tanstack/react-router";
import PaginaSecao from "@/pages/site/PaginaSecao";

export const Route = createFileRoute("/_publico/venda-conosco")({
  component: () => (
    <PaginaSecao
      titulo="venda conosco"
      subtitulo="Um imóvel de alto padrão não se vende pela quantidade de visitas, e sim pela qualidade de cada uma delas."
    />
  ),
});
