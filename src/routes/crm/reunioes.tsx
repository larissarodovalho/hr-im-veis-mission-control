import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Meetings from "@/pages/Meetings";

export const Route = createFileRoute("/crm/reunioes")({
  component: () => (
    <MarketingRoute menuKey="reunioes"><Meetings /></MarketingRoute>
  ),
});
