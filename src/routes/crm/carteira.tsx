import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import CarteiraDistribuicao from "@/pages/CarteiraDistribuicao";

export const Route = createFileRoute("/crm/carteira")({
  component: () => (
    <StaffRoute><CarteiraDistribuicao /></StaffRoute>
  ),
});
