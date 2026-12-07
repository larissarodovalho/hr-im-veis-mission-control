import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import WhatsApp from "@/pages/WhatsApp";

export const Route = createFileRoute("/crm/whatsapp")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="whatsapp">
        <WhatsApp />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
