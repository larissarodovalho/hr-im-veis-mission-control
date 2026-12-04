import { createFileRoute } from "@tanstack/react-router";
import HomePage from "@/pages/site/HomePage";
import capa from "@/assets/site/home-capa.jpg.asset.json";
import { SITE_URL } from "@/lib/siteCompartilhamento";

export const Route = createFileRoute("/_publico/")({
  // Prévia do link da página inicial: a mesma imagem de capa que abre o site.
  head: () => ({
    meta: [
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:image", content: `${SITE_URL}${capa.url}` },
      { name: "twitter:image", content: `${SITE_URL}${capa.url}` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
  }),
  component: HomePage,
});
