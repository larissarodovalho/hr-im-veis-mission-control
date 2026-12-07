import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Contratos from "@/pages/Contratos";

export const Route = createFileRoute("/crm/contratos")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="contratos">
        <Contratos />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
