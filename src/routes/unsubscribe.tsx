import { createFileRoute } from "@tanstack/react-router";
import UnsubscribePage from "@/pages/UnsubscribePage";

export const Route = createFileRoute("/unsubscribe")({
  head: () => ({
    meta: [
      { title: "Cancelar inscrição · HR Imóveis" },
      { name: "description", content: "Cancele o recebimento dos e-mails da HR Imóveis." },
      { property: "og:title", content: "Cancelar inscrição · HR Imóveis" },
      { property: "og:description", content: "Cancele o recebimento dos e-mails da HR Imóveis." },
    ],
  }),
  component: UnsubscribePage,
});
