import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/lancamentos")({
  component: () => (
    <CategoriaImoveisPage key="lancamentos" categoria="lancamentos" />
  ),
});
