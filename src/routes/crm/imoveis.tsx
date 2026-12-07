import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Imoveis from "@/pages/Imoveis";

export const Route = createFileRoute("/crm/imoveis")({
  component: () => (
    <ProtectedRoute>
      <Imoveis />
    </ProtectedRoute>
  ),
});
