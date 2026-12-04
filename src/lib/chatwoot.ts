import { supabase } from "@/integrations/supabase/client";

export const CHATWOOT_BASE_URL = "https://app.chatwoot.com";
export const CHATWOOT_ACCOUNT_ID = 200290;

/** Link da conversa no Chatwoot; null quando o lead ainda não tem conversa. */
export function chatwootConversaUrl(conversationId: number | string | null | undefined): string | null {
  const id = Number(conversationId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return `${CHATWOOT_BASE_URL}/app/accounts/${CHATWOOT_ACCOUNT_ID}/conversations/${id}`;
}

export type CorretorRodizio = {
  user_id: string;
  nome: string | null;
  ativo: boolean;
  chatwoot_agent_id: number | null;
  participa_rodizio: boolean;
  ordem_rodizio: number | null;
};

/** Fila do rodízio: só quem participa, está ativo e tem agente no Chatwoot, na ordem definida. */
export function filaDoRodizio<T extends CorretorRodizio>(corretores: T[]): T[] {
  return corretores
    .filter((c) => c.participa_rodizio && c.ativo && c.chatwoot_agent_id != null)
    .sort(
      (a, b) =>
        (a.ordem_rodizio ?? Number.MAX_SAFE_INTEGER) - (b.ordem_rodizio ?? Number.MAX_SAFE_INTEGER) ||
        (a.nome ?? "").localeCompare(b.nome ?? "") ||
        a.user_id.localeCompare(b.user_id),
    );
}

/**
 * Próximo corretor a receber um lead (mesma regra da função `chatwoot_receber_conversa` do banco):
 * o seguinte ao último que recebeu; se o último saiu da fila, o seguinte à ordem que ele ocupava.
 */
export function proximoDoRodizio<T extends CorretorRodizio>(
  corretores: T[],
  ultimoCorretorId: string | null,
  ultimaOrdem: number | null,
): T | null {
  const fila = filaDoRodizio(corretores);
  if (!fila.length) return null;
  let pos = fila.findIndex((c) => c.user_id === ultimoCorretorId);
  if (pos < 0) {
    pos = ultimaOrdem == null ? -1 : fila.filter((c) => c.ordem_rodizio != null && c.ordem_rodizio <= ultimaOrdem).length - 1;
  }
  return fila[(pos + 1) % fila.length] ?? null;
}

export type ResultadoSincronizacao = {
  transferido: boolean;
  chatwoot: "atribuido" | "sem_conversa" | "sem_agente" | "erro";
};

/**
 * Sincroniza a conversa do lead com o corretor responsável. Com `corretorId` informado,
 * também transfere o lead (somente admin/gestor) e registra no histórico.
 */
export async function sincronizarLeadChatwoot(leadId: string, corretorId?: string | null): Promise<ResultadoSincronizacao> {
  const body: Record<string, unknown> = { lead_id: leadId };
  if (corretorId !== undefined) body["corretor_id"] = corretorId;
  const { data, error } = await supabase.functions.invoke("chatwoot-transferir-lead", { body });
  if (error) {
    let mensagem = error.message;
    try {
      const detalhe = await (error as any).context?.json?.();
      if (typeof detalhe?.error === "string") mensagem = detalhe.error;
    } catch { /* mantém a mensagem padrão */ }
    throw new Error(mensagem);
  }
  return data as ResultadoSincronizacao;
}
