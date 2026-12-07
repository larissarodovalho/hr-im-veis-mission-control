import { createFileRoute } from "@tanstack/react-router";
import ResetPassword from "@/pages/ResetPassword";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [
      { title: "Redefinir senha · HR Imóveis" },
      { name: "description", content: "Defina uma nova senha de acesso ao CRM da HR Imóveis." },
      { property: "og:title", content: "Redefinir senha · HR Imóveis" },
      { property: "og:description", content: "Defina uma nova senha de acesso ao CRM da HR Imóveis." },
    ],
  }),
  component: ResetPassword,
});
