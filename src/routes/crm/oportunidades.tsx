import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Oportunidades from "@/pages/Oportunidades";

export const Route = createFileRoute("/crm/oportunidades")({
  component: () => (
    <MarketingRoute menuKey="oportunidades"><Oportunidades /></MarketingRoute>
  ),
});
