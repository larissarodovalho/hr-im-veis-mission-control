import { createFileRoute } from "@tanstack/react-router";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";

export const Route = createFileRoute("/_publico/oportunidades")({
  component: () => (
    <CategoriaImoveisPage key="oportunidades" categoria="oportunidades" />
  ),
});
