import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import Dashboard from "@/pages/Dashboard";

export const Route = createFileRoute("/crm/")({
  component: () => (
    <StaffRoute allowMarketing><Dashboard /></StaffRoute>
  ),
});
