import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MinhaCarteira from "@/pages/MinhaCarteira";

export const Route = createFileRoute("/crm/minha-carteira")({
  component: () => (
    <ProtectedRoute>
      <MinhaCarteira />
    </ProtectedRoute>
  ),
});
