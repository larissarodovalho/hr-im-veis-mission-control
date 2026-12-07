import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import MetaAdsMapping from "@/pages/MetaAdsMapping";

export const Route = createFileRoute("/crm/meta-ads")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <MetaAdsMapping />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
