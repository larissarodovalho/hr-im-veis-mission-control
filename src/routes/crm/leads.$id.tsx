import { createFileRoute } from "@tanstack/react-router";
import LeadsRoute from "@/components/LeadsRoute";
import LeadDetail from "@/pages/LeadDetail";

export const Route = createFileRoute("/crm/leads/$id")({
  component: () => (
    <LeadsRoute><LeadDetail /></LeadsRoute>
  ),
});
