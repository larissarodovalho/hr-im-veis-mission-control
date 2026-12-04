import { createFileRoute } from "@tanstack/react-router";
import AgendarPage from "@/pages/AgendarPage";
import AgendarErrorBoundary from "@/components/AgendarErrorBoundary";

export const Route = createFileRoute("/agendar/$token")({
  component: () => (
    <AgendarErrorBoundary><AgendarPage /></AgendarErrorBoundary>
  ),
});
