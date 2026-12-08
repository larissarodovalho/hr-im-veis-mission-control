// Leitura dos eventos de webhook do Chatwoot. Arquivo puro (sem Deno) para poder ser testado.

export const CHATWOOT_ACCOUNT_ID = 200290;
export const CHATWOOT_WHATSAPP_INBOX_ID = 162798;

export type ConversaChatwoot = {
  conversationId: number;
  contactId: number | null;
  telefone: string | null;
  nome: string | null;
  /** Página do site de onde o contato veio ("página Casas", "página do imóvel HR-0191 · Casa X"). */
  origem: string | null;
  /** Imóvel (código · nome) quando o contato veio da página de um imóvel. */
  imovel: string | null;
};

export type LeituraEvento =
  | { ok: true; conversa: ConversaChatwoot }
  | { ok: false; motivo: string };

const inteiro = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isInteger(n) && n > 0 ? n : null;
};

const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Nome que o visitante digitou no site: a mensagem pronta começa com "Olá! Meu nome é Fulano." */
export function nomeDoSite(conteudo: unknown): string | null {
  if (typeof conteudo !== "string") return null;
  const achado = /\bmeu nome (?:é|e) ([^.\n]{2,80})\./i.exec(conteudo);
  return texto(achado?.[1]);
}

/** Última linha da mensagem pronta do site: "Origem: site HR Imóveis, página …". */
export function origemDoSite(conteudo: unknown): { origem: string | null; imovel: string | null } {
  const achado = typeof conteudo === "string" ? /^\s*Origem: site HR Imóveis, (.+)$/im.exec(conteudo) : null;
  const origem = texto(achado?.[1]?.slice(0, 300));
  const imovel = origem ? texto(/^página do imóvel (.+)$/i.exec(origem)?.[1]?.slice(0, 200)) : null;
  return { origem, imovel };
}

/**
 * Aceita `conversation_created` e, como reserva, `message_created` de mensagem recebida do cliente.
 * Qualquer outra caixa de entrada, conta ou evento é ignorado.
 */
export function lerEventoChatwoot(payload: any): LeituraEvento {
  if (!payload || typeof payload !== "object") return { ok: false, motivo: "payload_invalido" };
  const evento = payload.event;

  let conversa: any;
  let conteudo: unknown;
  if (evento === "conversation_created") {
    conversa = payload;
    conteudo = Array.isArray(payload.messages) ? payload.messages[0]?.content : undefined;
  } else if (evento === "message_created") {
    const tipo = payload.message_type;
    if (tipo !== "incoming" && tipo !== 0) return { ok: false, motivo: "mensagem_nao_recebida" };
    if (payload.private === true) return { ok: false, motivo: "nota_interna" };
    conversa = { ...(payload.conversation ?? {}) };
    conteudo = payload.content;
    if (conversa.inbox_id == null) conversa.inbox_id = payload.inbox?.id;
    if (!conversa.meta?.sender && payload.sender) conversa.meta = { ...(conversa.meta ?? {}), sender: payload.sender };
  } else {
    return { ok: false, motivo: "evento_ignorado" };
  }

  const contaId = inteiro(payload.account?.id ?? payload.account_id ?? conversa.account_id);
  if (contaId !== null && contaId !== CHATWOOT_ACCOUNT_ID) return { ok: false, motivo: "outra_conta" };
  if (inteiro(conversa.inbox_id) !== CHATWOOT_WHATSAPP_INBOX_ID) return { ok: false, motivo: "outra_caixa" };

  const conversationId = inteiro(conversa.id);
  if (conversationId === null) return { ok: false, motivo: "sem_conversa" };

  const sender = conversa.meta?.sender ?? {};
  return {
    ok: true,
    conversa: {
      conversationId,
      contactId: inteiro(sender.id) ?? inteiro(conversa.contact_inbox?.contact_id),
      telefone: texto(sender.phone_number) ?? texto(conversa.contact_inbox?.source_id),
      // O nome digitado no site vale mais que o do perfil do WhatsApp (muitas vezes apelido ou vazio).
      nome: nomeDoSite(conteudo) ?? texto(sender.name),
      ...origemDoSite(conteudo),
    },
  };
}

/** Comparação em tempo constante do segredo do webhook. */
export function segredoConfere(recebido: string | null, esperado: string | undefined): boolean {
  if (!recebido || !esperado) return false;
  const a = new TextEncoder().encode(recebido);
  const b = new TextEncoder().encode(esperado);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i % b.length]!;
  return diff === 0;
}
