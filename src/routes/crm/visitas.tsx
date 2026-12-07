import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Visits from "@/pages/Visits";

export const Route = createFileRoute("/crm/visitas")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="visitas">
        <Visits />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
