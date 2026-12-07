import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import ConfiguracoesPage from "@/pages/ConfiguracoesPage";

export const Route = createFileRoute("/crm/configuracoes")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <ConfiguracoesPage />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
