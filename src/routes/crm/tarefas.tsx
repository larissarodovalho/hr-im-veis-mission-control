import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Tasks from "@/pages/Tasks";

export const Route = createFileRoute("/crm/tarefas")({
  component: () => (
    <MarketingRoute menuKey="tarefas"><Tasks /></MarketingRoute>
  ),
});
