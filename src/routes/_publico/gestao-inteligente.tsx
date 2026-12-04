import { createFileRoute } from "@tanstack/react-router";
import PaginaSecao from "@/pages/site/PaginaSecao";

export const Route = createFileRoute("/_publico/gestao-inteligente")({
  component: () => (
    <PaginaSecao
      titulo="gestão inteligente"
      subtitulo="A forma mais precisa de vender um imóvel de alto padrão"
    />
  ),
});
