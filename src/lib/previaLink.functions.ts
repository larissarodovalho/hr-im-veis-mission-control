// Prévia dos links temporários (/l/:token) para WhatsApp e redes sociais.
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

// Só robôs de prévia recebem os dados: visitantes reais carregam o link no navegador,
// onde a abertura é contada e a validade começa.
const ROBO = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|embedly|pinterest|linkedin/i;

const Entrada = z.object({ token: z.string().trim().min(8).max(128) });

export interface PreviaLinkTemporario {
  titulo: string;
  imagem: string | null;
}

export const buscarPreviaLink = createServerFn({ method: "GET" })
  .inputValidator((entrada: unknown) => Entrada.parse(entrada))
  .handler(async ({ data }): Promise<PreviaLinkTemporario | null> => {
    const agente = getRequestHeader("user-agent") ?? "";
    if (!ROBO.test(agente)) return null;
    const base = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
    const chave = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    try {
      // O agente "bot" faz o serviço dos links tratar a leitura como prévia: não conta acesso
      // nem inicia a validade.
      const resposta = await fetch(`${base}/functions/v1/imovel-link-publico`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: chave, "User-Agent": "hrimoveis-link-preview-bot" },
        body: JSON.stringify({ token: data.token, action: "open" }),
      });
      if (!resposta.ok) return null;
      const link = (await resposta.json()) as {
        status?: string;
        titulo?: string | null;
        itens?: { titulo: string | null; fotos: string[] }[];
      };
      if (link.status !== "ativo" || !link.itens?.length) return null;
      const primeiro = link.itens[0];
      const nome = link.titulo?.trim() || primeiro?.titulo?.trim() || "Imóvel selecionado para você";
      return { titulo: `${nome} · HR Imóveis`, imagem: primeiro?.fotos[0] ?? null };
    } catch {
      return null;
    }
  });
