import { createFileRoute } from "@tanstack/react-router";
import ImoveisPage from "@/pages/site/ImoveisPage";

export const Route = createFileRoute("/_publico/imoveis")({
  component: ImoveisPage,
});
