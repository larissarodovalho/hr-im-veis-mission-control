import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import LeadsRoute from "@/components/LeadsRoute";
import LeadDetail from "@/pages/LeadDetail";

export const Route = createFileRoute("/crm/leads/$id")({
  component: () => (
    <ProtectedRoute>
      <LeadsRoute>
        <LeadDetail />
      </LeadsRoute>
    </ProtectedRoute>
  ),
});
