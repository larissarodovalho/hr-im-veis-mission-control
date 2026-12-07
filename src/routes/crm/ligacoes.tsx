import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Calls from "@/pages/Calls";

export const Route = createFileRoute("/crm/ligacoes")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="ligacoes">
        <Calls />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
