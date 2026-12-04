import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Calls from "@/pages/Calls";

export const Route = createFileRoute("/crm/ligacoes")({
  component: () => (
    <MarketingRoute menuKey="ligacoes"><Calls /></MarketingRoute>
  ),
});
