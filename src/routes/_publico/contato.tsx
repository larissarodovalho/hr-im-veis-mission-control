import { createFileRoute } from "@tanstack/react-router";
import ContatoPage from "@/pages/site/ContatoPage";

export const Route = createFileRoute("/_publico/contato")({
  component: ContatoPage,
});
