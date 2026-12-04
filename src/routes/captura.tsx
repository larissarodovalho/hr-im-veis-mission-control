import { createFileRoute } from "@tanstack/react-router";
import CapturaPage from "@/pages/CapturaPage";

export const Route = createFileRoute("/captura")({
  component: CapturaPage,
});
