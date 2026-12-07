import { createFileRoute } from "@tanstack/react-router";
import SiteLayout from "@/components/site/SiteLayout";

// Moldura única do site público: cabeçalho, menu lateral, analytics e rodapé.
export const Route = createFileRoute("/_publico")({
  component: SiteLayout,
});
