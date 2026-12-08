// Recebe eventos do Chatwoot (WhatsApp): liga a conversa ao lead, aplica o rodízio
// e atribui a conversa ao corretor no Chatwoot. Público, protegido por ?secret=.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { lerEventoChatwoot, segredoConfere } from "../_shared/chatwoot-payload.ts";
import { atribuirConversaChatwoot } from "../_shared/chatwoot.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const esperado = Deno.env.get("CHATWOOT_WEBHOOK_SECRET")?.trim();
  if (!esperado) return json({ error: "Webhook não configurado" }, 503);
  if (!segredoConfere(new URL(req.url).searchParams.get("secret"), esperado)) {
    return json({ error: "Unauthorized" }, 401);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const leitura = lerEventoChatwoot(payload);
  if (!leitura.ok) return json({ ok: true, ignorado: leitura.motivo });
  const { conversationId, contactId, telefone, nome, origem, imovel } = leitura.conversa;

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Idempotente e atômico: a função do banco trava a fila e reconhece eventos repetidos.
  const { data, error } = await admin.rpc("chatwoot_receber_conversa", {
    p_conversation_id: conversationId,
    p_contact_id: contactId,
    p_telefone: telefone,
    p_nome: nome,
    p_origem: origem,
    p_imovel: imovel,
  });
  const r = data as {
    lead_id: string; corretor_id: string | null; chatwoot_agent_id: number | null;
    criado: boolean; rodizio: boolean; ja_processado: boolean; atribuir: boolean;
    reaberto?: boolean; etapa?: string; motivo?: string;
  } | null;

  // Sem lead gravado não há atribuição no Chatwoot: o erro fica registrado e o Chatwoot reenvia.
  if (error || !r?.lead_id) {
    console.error("[chatwoot-webhook] lead NÃO gravado; conversa não atribuída", JSON.stringify({
      conversa: conversationId, contato: contactId, evento: (payload as any)?.event,
      erro: error?.message ?? "função não devolveu o lead", codigo: error?.code, detalhe: error?.details,
    }));
    return json({ error: "Falha ao registrar a conversa" }, 500);
  }

  console.log("[chatwoot-webhook] conversa registrada", JSON.stringify({
    conversa: conversationId, evento: (payload as any)?.event, lead: r.lead_id,
    resultado: r.ja_processado ? "ja_ligado" : r.criado ? "lead_criado" : "lead_existente",
    etapa: r.etapa, corretor_definido_por: r.motivo, rodizio: r.rodizio, reaberto: r.reaberto ?? false, corretor: r.corretor_id, agente: r.chatwoot_agent_id,
  }));

  let atribuido = false;
  if (r.atribuir && r.chatwoot_agent_id) {
    const res = await atribuirConversaChatwoot(conversationId, r.chatwoot_agent_id);
    if (res.ok) {
      atribuido = true;
      await admin.from("leads").update({ chatwoot_atribuicao_pendente: false }).eq("id", r.lead_id);
    } else {
      // Fica pendente: a próxima mensagem do cliente tenta de novo.
      console.error("[chatwoot-webhook] falha ao atribuir conversa", conversationId, res.erro);
    }
  }

  return json({
    ok: true,
    lead_id: r.lead_id,
    criado: r.criado,
    rodizio: r.rodizio,
    ja_processado: r.ja_processado,
    atribuido,
  });
});
