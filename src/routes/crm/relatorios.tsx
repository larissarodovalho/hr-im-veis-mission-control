import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import Reports from "@/pages/Reports";

export const Route = createFileRoute("/crm/relatorios")({
  component: () => (
    <StaffRoute><Reports /></StaffRoute>
  ),
});
