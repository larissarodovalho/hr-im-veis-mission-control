import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import Users from "@/pages/UsuariosAdminPage";

export const Route = createFileRoute("/crm/usuarios")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <Users />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
