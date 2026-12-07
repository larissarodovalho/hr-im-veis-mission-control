import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/pages/Auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · HR Imóveis" },
      { name: "description", content: "Acesso da equipe ao CRM da HR Imóveis." },
      { property: "og:title", content: "Entrar · HR Imóveis" },
      { property: "og:description", content: "Acesso da equipe ao CRM da HR Imóveis." },
    ],
  }),
  component: Auth,
});
