import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Accounts from "@/pages/Accounts";

export const Route = createFileRoute("/crm/contas/")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="contas">
        <Accounts />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
