import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import MetaAdsMapping from "@/pages/MetaAdsMapping";

export const Route = createFileRoute("/crm/meta-ads")({
  component: () => (
    <StaffRoute><MetaAdsMapping /></StaffRoute>
  ),
});
