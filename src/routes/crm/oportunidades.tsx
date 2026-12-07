import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Oportunidades from "@/pages/Oportunidades";

export const Route = createFileRoute("/crm/oportunidades")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="oportunidades">
        <Oportunidades />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
