import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Documents from "@/pages/Documents";

export const Route = createFileRoute("/crm/documentos/")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="documentos">
        <Documents />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
