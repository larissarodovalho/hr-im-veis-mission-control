import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Documents from "@/pages/Documents";

export const Route = createFileRoute("/crm/documentos/")({
  component: () => (
    <MarketingRoute menuKey="documentos"><Documents /></MarketingRoute>
  ),
});
