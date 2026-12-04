import { createFileRoute } from "@tanstack/react-router";
import MarketingRoute from "@/components/MarketingRoute";
import Accounts from "@/pages/Accounts";

export const Route = createFileRoute("/crm/contas/")({
  component: () => (
    <MarketingRoute menuKey="contas"><Accounts /></MarketingRoute>
  ),
});
