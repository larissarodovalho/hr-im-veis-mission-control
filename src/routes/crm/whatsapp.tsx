import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import WhatsApp from "@/pages/WhatsApp";

export const Route = createFileRoute("/crm/whatsapp")({
  component: () => (
    <MarketingRoute menuKey="whatsapp"><WhatsApp /></MarketingRoute>
  ),
});
