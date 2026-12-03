// Chamadas à API do Chatwoot. O token fica só no servidor (CHATWOOT_API_TOKEN).
import { CHATWOOT_ACCOUNT_ID } from "./chatwoot-payload.ts";

const CHATWOOT_BASE_URL = "https://app.chatwoot.com";

/** Atribui a conversa ao agente no Chatwoot. Retorna erro em texto, sem lançar. */
export async function atribuirConversaChatwoot(
  conversationId: number,
  agentId: number,
): Promise<{ ok: true } | { ok: false; erro: string }> {
  const token = Deno.env.get("CHATWOOT_API_TOKEN");
  if (!token) return { ok: false, erro: "CHATWOOT_API_TOKEN não configurado" };
  try {
    const res = await fetch(
      `${CHATWOOT_BASE_URL}/api/v1/accounts/${CHATWOOT_ACCOUNT_ID}/conversations/${conversationId}/assignments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", api_access_token: token },
        body: JSON.stringify({ assignee_id: agentId }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) {
      const corpo = (await res.text()).slice(0, 300);
      return { ok: false, erro: `Chatwoot respondeu ${res.status}: ${corpo}` };
    }
    await res.body?.cancel();
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}
