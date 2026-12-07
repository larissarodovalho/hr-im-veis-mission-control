import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppLayout from "@/components/AppLayout";

// CRM: área interna, só renderiza no navegador (depende da sessão do usuário).
export const Route = createFileRoute("/crm")({
  ssr: false,
  head: () => ({
    meta: [{ title: "CRM · HR Imóveis" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <ProtectedRoute>
      <ErrorBoundary>
        <AppLayout />
      </ErrorBoundary>
    </ProtectedRoute>
  ),
});
