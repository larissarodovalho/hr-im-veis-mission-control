import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import Reports from "@/pages/Reports";

export const Route = createFileRoute("/crm/relatorios")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <Reports />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
