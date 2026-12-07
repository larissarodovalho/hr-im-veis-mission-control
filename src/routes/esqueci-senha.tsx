import { createFileRoute } from "@tanstack/react-router";
import ForgotPassword from "@/pages/ForgotPassword";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({
    meta: [
      { title: "Esqueci minha senha · HR Imóveis" },
      { name: "description", content: "Recupere o acesso ao CRM da HR Imóveis." },
      { property: "og:title", content: "Esqueci minha senha · HR Imóveis" },
      { property: "og:description", content: "Recupere o acesso ao CRM da HR Imóveis." },
    ],
  }),
  component: ForgotPassword,
});
