import { useEffect } from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import NotFound from "@/pages/NotFound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { ehErroDeVersaoAntiga, recarregarParaVersaoNova } from "@/lib/versaoNova";
import appCss from "../styles.css?url";

const TITULO = "HR Imóveis · Alto padrão em Sinop, MT";
const DESCRICAO =
  "Imóveis de alto padrão em Sinop, Mato Grosso. Casas, apartamentos e lotes com atendimento personalizado da HR Imóveis, de Hans Rodovalho.";
// Prévia padrão do site; a página de cada imóvel troca pela própria foto de capa.
const IMAGEM_PADRAO =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/TuYGnKK4UdMXA3c7nIcMVxqZZu53/social-images/social-1777561843110-logo_hr_imoveis.webp";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "google", content: "notranslate" },
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { name: "author", content: "Lovable" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { property: "og:image", content: IMAGEM_PADRAO },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRICAO },
      { name: "twitter:image", content: IMAGEM_PADRAO },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Kanit:wght@100;200;300&display=swap",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" translate="no" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="notranslate">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    // Aba aberta antes de uma atualização: busca a versão atual em vez de ficar em branco.
    const aoFalharArquivo = (evento: Event) => {
      if (recarregarParaVersaoNova()) evento.preventDefault();
    };
    window.addEventListener("vite:preloadError", aoFalharArquivo);
    return () => window.removeEventListener("vite:preloadError", aoFalharArquivo);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const versaoAntiga = ehErroDeVersaoAntiga(error);
  useEffect(() => {
    if (versaoAntiga && recarregarParaVersaoNova()) return;
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error, versaoAntiga]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-medium">
          {versaoAntiga ? "Nova versão disponível" : "Esta página não carregou"}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {versaoAntiga
            ? "O site foi atualizado enquanto esta aba estava aberta. Recarregue para abrir a página normalmente."
            : "Algo deu errado ao abrir esta página. Tente novamente ou volte ao início."}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => {
              if (versaoAntiga) {
                window.location.reload();
                return;
              }
              router.invalidate();
              reset();
            }}
          >
            {versaoAntiga ? "Recarregar página" : "Tentar novamente"}
          </button>
          <a href="/" className="rounded-md border border-border px-4 py-2 text-sm font-medium">
            Ir ao início
          </a>
        </div>
      </div>
    </div>
  );
}
