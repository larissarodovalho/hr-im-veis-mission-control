import { describe, expect, it } from "vitest";
import { lerEventoChatwoot, segredoConfere } from "../../supabase/functions/_shared/chatwoot-payload";
import { chatwootConversaUrl, proximoDoRodizio, type CorretorRodizio } from "@/lib/chatwoot";

const corretor = (id: string, ordem: number | null, extra: Partial<CorretorRodizio> = {}): CorretorRodizio => ({
  user_id: id, nome: id, ativo: true, chatwoot_agent_id: 1, participa_rodizio: true, ordem_rodizio: ordem, ...extra,
});

describe("webhook do Chatwoot", () => {
  const sender = { id: 77, name: "Maria Silva", phone_number: "+556692752065" };

  it("lê conversation_created da caixa do WhatsApp", () => {
    const r = lerEventoChatwoot({ event: "conversation_created", id: 15, inbox_id: 162798, account: { id: 200290 }, meta: { sender } });
    expect(r).toEqual({ ok: true, conversa: { conversationId: 15, contactId: 77, telefone: "+556692752065", nome: "Maria Silva", origem: null, imovel: null } });
  });

  it("ignora conversas de outra caixa de entrada", () => {
    const r = lerEventoChatwoot({ event: "conversation_created", id: 15, inbox_id: 999, meta: { sender } });
    expect(r).toEqual({ ok: false, motivo: "outra_caixa" });
  });

  it("usa message_created recebida como reserva e ignora mensagens enviadas pelo atendente", () => {
    const base = { event: "message_created", id: 900, conversation: { id: 15, inbox_id: 162798, meta: { sender } } };
    expect(lerEventoChatwoot({ ...base, message_type: "incoming" })).toMatchObject({ ok: true, conversa: { conversationId: 15 } });
    expect(lerEventoChatwoot({ ...base, message_type: "outgoing" })).toEqual({ ok: false, motivo: "mensagem_nao_recebida" });
  });

  it("ignora outros eventos", () => {
    expect(lerEventoChatwoot({ event: "conversation_updated", id: 15, inbox_id: 162798 })).toEqual({ ok: false, motivo: "evento_ignorado" });
  });

  it("aceita somente o segredo exato", () => {
    expect(segredoConfere("abc123", "abc123")).toBe(true);
    expect(segredoConfere("abc12", "abc123")).toBe(false);
    expect(segredoConfere(null, "abc123")).toBe(false);
    expect(segredoConfere("abc123", undefined)).toBe(false);
  });
});

describe("rodízio de corretores", () => {
  const fila = [corretor("a", 1), corretor("b", 2), corretor("c", 3)];

  it("entrega ao seguinte do último que recebeu e volta ao início", () => {
    expect(proximoDoRodizio(fila, null, null)?.user_id).toBe("a");
    expect(proximoDoRodizio(fila, "a", 1)?.user_id).toBe("b");
    expect(proximoDoRodizio(fila, "c", 3)?.user_id).toBe("a");
  });

  it("pula quem não participa, está desativado ou não tem agente no Chatwoot", () => {
    const comFora = [corretor("a", 1), corretor("b", 2, { participa_rodizio: false }), corretor("c", 3, { ativo: false }),
      corretor("d", 4, { chatwoot_agent_id: null }), corretor("e", 5)];
    expect(proximoDoRodizio(comFora, "a", 1)?.user_id).toBe("e");
  });

  it("continua da posição do último quando ele saiu da fila", () => {
    const semB = [corretor("a", 1), corretor("b", 2, { participa_rodizio: false }), corretor("c", 3)];
    expect(proximoDoRodizio(semB, "b", 2)?.user_id).toBe("c");
  });

  it("não escolhe ninguém com a fila vazia", () => {
    expect(proximoDoRodizio([], null, null)).toBeNull();
  });
});

describe("link da conversa", () => {
  it("monta o link do Chatwoot só quando há conversa", () => {
    expect(chatwootConversaUrl(15)).toBe("https://app.chatwoot.com/app/accounts/200290/conversations/15");
    expect(chatwootConversaUrl(null)).toBeNull();
  });
});
