import { createFileRoute } from "@tanstack/react-router";
import MinhaCarteira from "@/pages/MinhaCarteira";

export const Route = createFileRoute("/crm/minha-carteira")({
  component: MinhaCarteira,
});
