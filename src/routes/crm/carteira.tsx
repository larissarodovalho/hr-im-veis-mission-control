import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import CarteiraDistribuicao from "@/pages/CarteiraDistribuicao";

export const Route = createFileRoute("/crm/carteira")({
  component: () => (
    <ProtectedRoute>
      <StaffRoute>
        <CarteiraDistribuicao />
      </StaffRoute>
    </ProtectedRoute>
  ),
});
