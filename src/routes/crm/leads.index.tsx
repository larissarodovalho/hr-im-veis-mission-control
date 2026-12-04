import { createFileRoute } from "@tanstack/react-router";
import LeadsRoute from "@/components/LeadsRoute";
import Leads from "@/pages/Leads";

export const Route = createFileRoute("/crm/leads/")({
  component: () => (
    <LeadsRoute><Leads /></LeadsRoute>
  ),
});
