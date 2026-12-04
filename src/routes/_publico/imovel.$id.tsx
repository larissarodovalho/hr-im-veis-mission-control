import { createFileRoute } from "@tanstack/react-router";
import ImovelDetalhePage from "@/pages/site/ImovelDetalhePage";
import { cabecalhoImovel } from "@/lib/siteCompartilhamento";
import { buscarImovel } from "@/lib/siteImoveis";

export const Route = createFileRoute("/_publico/imovel/$id")({
  // Carregado no servidor para que o link compartilhado já traga a foto e os dados do imóvel.
  loader: async ({ params }) => {
    try {
      return await buscarImovel(params.id);
    } catch {
      return null;
    }
  },
  head: ({ loaderData, params }) => cabecalhoImovel(loaderData ?? null, params.id),
  component: PaginaImovel,
});

function PaginaImovel() {
  return <ImovelDetalhePage inicial={Route.useLoaderData()} />;
}
