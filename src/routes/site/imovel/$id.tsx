import { createFileRoute } from "@tanstack/react-router";
import { Navigate, useParams } from "@/lib/router-compat";

const RedirectImovel = () => {
  const { id } = useParams();
  return <Navigate to={`/imovel/${id}`} replace />;
};

export const Route = createFileRoute("/site/imovel/$id")({
  component: RedirectImovel,
});
