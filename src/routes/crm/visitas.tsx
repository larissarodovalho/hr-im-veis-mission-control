import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Visits from "@/pages/Visits";

export const Route = createFileRoute("/crm/visitas")({
  component: () => (
    <MarketingRoute menuKey="visitas"><Visits /></MarketingRoute>
  ),
});
