import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import Dashboard from "@/pages/Dashboard";

export const Route = createFileRoute("/crm/")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute allowMarketing>
        <Dashboard />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
