import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import ConfiguracoesPage from "@/pages/ConfiguracoesPage";

export const Route = createFileRoute("/crm/configuracoes")({
  component: () => (
    <StaffRoute><ConfiguracoesPage /></StaffRoute>
  ),
});
