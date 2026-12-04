import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/apartamentos")({
  component: () => (
    <CategoriaImoveisPage key="apartamentos" categoria="apartamentos" />
  ),
});
