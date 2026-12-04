import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import Users from "@/pages/UsuariosAdminPage";

export const Route = createFileRoute("/crm/usuarios")({
  component: () => (
    <StaffRoute><Users /></StaffRoute>
  ),
});
