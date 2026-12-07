import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Schedule from "@/pages/Schedule";

export const Route = createFileRoute("/crm/agenda")({
  component: () => (
    <ProtectedRoute>
      <Schedule />
    </ProtectedRoute>
  ),
});
