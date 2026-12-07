import { createFileRoute } from "@tanstack/react-router";
import Landing from "@/pages/Landing";

export const Route = createFileRoute("/landing")({
  head: () => ({
    meta: [
      { title: "CRM · HR Imóveis" },
      { name: "description", content: "CRM da HR Imóveis." },
      { property: "og:title", content: "CRM · HR Imóveis" },
      { property: "og:description", content: "CRM da HR Imóveis." },
    ],
  }),
  component: Landing,
});
