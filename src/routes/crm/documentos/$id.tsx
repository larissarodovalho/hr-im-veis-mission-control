import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import DocumentDetail from "@/pages/DocumentDetail";

export const Route = createFileRoute("/crm/documentos/$id")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="documentos">
        <DocumentDetail />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
