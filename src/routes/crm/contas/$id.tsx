import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import AccountDetail from "@/pages/AccountDetail";

export const Route = createFileRoute("/crm/contas/$id")({
  component: () => (
    <ProtectedRoute>
      <AccountDetail />
    </ProtectedRoute>
  ),
});
