import { createFileRoute } from "@tanstack/react-router";
import SobrePage from "@/pages/site/SobrePage";

export const Route = createFileRoute("/_publico/sobre")({
  component: SobrePage,
});
