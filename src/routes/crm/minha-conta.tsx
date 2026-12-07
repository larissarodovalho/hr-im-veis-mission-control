import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MinhaContaPage from "@/pages/MinhaContaPage";

export const Route = createFileRoute("/crm/minha-conta")({
  component: () => (
    <ProtectedRoute>
      <MinhaContaPage />
    </ProtectedRoute>
  ),
});
