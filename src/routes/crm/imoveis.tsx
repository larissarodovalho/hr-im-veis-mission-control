import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Imoveis from "@/pages/Imoveis";

export const Route = createFileRoute("/crm/imoveis")({
  head: () => ({ meta: [
    { title: "Cadastro de imóveis · CRM HR Imóveis" },
    { name: "description", content: "Consulte e gerencie os imóveis e valores de oportunidade no CRM da HR Imóveis." },
    { property: "og:title", content: "Cadastro de imóveis · CRM HR Imóveis" },
    { property: "og:description", content: "Gestão de imóveis e valores de oportunidade da HR Imóveis." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => (
    <ProtectedRoute>
      <Imoveis />
    </ProtectedRoute>
  ),
});
