import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppLayout from "@/components/AppLayout";

export const Route = createFileRoute("/crm")({
  component: () => (
    <ProtectedRoute>
      <ErrorBoundary>
        <AppLayout />
      </ErrorBoundary>
    </ProtectedRoute>
  ),
});
