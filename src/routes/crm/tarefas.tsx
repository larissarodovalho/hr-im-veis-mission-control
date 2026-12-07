import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MarketingRoute from "@/components/MarketingRoute";
import Tasks from "@/pages/Tasks";

export const Route = createFileRoute("/crm/tarefas")({
  component: () => (
    <ProtectedRoute>
      <MarketingRoute menuKey="tarefas">
        <Tasks />
      </MarketingRoute>
    </ProtectedRoute>
  ),
});
