import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/lotes")({
  component: () => (
    <CategoriaImoveisPage key="lotes" categoria="lotes" />
  ),
});
