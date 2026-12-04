import { createFileRoute } from "@tanstack/react-router";
import MinhaContaPage from "@/pages/MinhaContaPage";

export const Route = createFileRoute("/crm/minha-conta")({
  component: MinhaContaPage,
});
