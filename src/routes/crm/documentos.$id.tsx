import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import DocumentDetail from "@/pages/DocumentDetail";

export const Route = createFileRoute("/crm/documentos/$id")({
  component: () => (
    <MarketingRoute menuKey="documentos"><DocumentDetail /></MarketingRoute>
  ),
});
