import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Contratos from "@/pages/Contratos";

export const Route = createFileRoute("/crm/contratos")({
  component: () => (
    <MarketingRoute menuKey="contratos"><Contratos /></MarketingRoute>
  ),
});
