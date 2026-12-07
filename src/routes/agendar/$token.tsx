import { createFileRoute } from "@tanstack/react-router";
import AgendarErrorBoundary from "@/components/AgendarErrorBoundary";
import AgendarPage from "@/pages/AgendarPage";

export const Route = createFileRoute("/agendar/$token")({
  head: () => ({
    meta: [
      { title: "Agendar visita · HR Imóveis" },
      { name: "description", content: "Escolha o melhor horário para a sua visita com a HR Imóveis." },
      { property: "og:title", content: "Agendar visita · HR Imóveis" },
      { property: "og:description", content: "Escolha o melhor horário para a sua visita com a HR Imóveis." },
    ],
  }),
  component: () => (
    <AgendarErrorBoundary>
      <AgendarPage />
    </AgendarErrorBoundary>
  ),
});
