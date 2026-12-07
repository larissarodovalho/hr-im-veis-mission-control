import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import Newsletter from "@/pages/Newsletter";

export const Route = createFileRoute("/crm/newsletter")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <Newsletter />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
