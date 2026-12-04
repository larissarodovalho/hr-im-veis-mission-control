import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import Newsletter from "@/pages/Newsletter";

export const Route = createFileRoute("/crm/newsletter")({
  component: () => (
    <StaffRoute><Newsletter /></StaffRoute>
  ),
});
