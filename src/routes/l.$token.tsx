import { createFileRoute } from "@tanstack/react-router";
import LinkImovelPublico from "@/pages/LinkImovelPublico";

export const Route = createFileRoute("/l/$token")({
  component: LinkImovelPublico,
});
