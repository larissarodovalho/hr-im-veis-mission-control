import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Meetings from "@/pages/Meetings";

export const Route = createFileRoute("/crm/reunioes")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="reunioes">
        <Meetings />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
