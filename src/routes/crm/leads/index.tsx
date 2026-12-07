import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LeadsRoute from "@/components/LeadsRoute";
import Leads from "@/pages/Leads";

export const Route = createFileRoute("/crm/leads/")({
  component: () => (
    <ProtectedRoute>
      <LeadsRoute>
        <Leads />
      </LeadsRoute>
    </ProtectedRoute>
  ),
});
