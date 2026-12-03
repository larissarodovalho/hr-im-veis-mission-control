// Transfere o lead para outro corretor (admin/gestor) e repete a atribuição no Chatwoot.
// Sem `corretor_id`, apenas sincroniza a conversa com o corretor atual do lead.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { getCaller, userHasRole, userScopedClient } from "../_shared/auth.ts";
import { atribuirConversaChatwoot } from "../_shared/chatwoot.ts";

const BodySchema = z.object({
  lead_id: z.string().uuid(),
  corretor_id: z.string().uuid().nullable().optional(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const caller = await getCaller(req);
  if (!caller || caller.kind !== "user") return json({ error: "Unauthorized" }, 401);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { lead_id, corretor_id } = parsed.data;

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const comoUsuario = userScopedClient(caller.authHeader);

  // O lead precisa ser visível para quem chama (mesmas regras de acesso da tela).
  const { data: visivel } = await comoUsuario.from("leads").select("id, corretor_id").eq("id", lead_id).maybeSingle();
  if (!visivel) return json({ error: "Lead não encontrado" }, 404);

  let transferido = false;
  if (corretor_id !== undefined && corretor_id !== visivel.corretor_id) {
    if (!(await userHasRole(caller.userId, ["admin", "gestor"]))) {
      return json({ error: "Somente administradores e gestores podem transferir o lead." }, 403);
    }
    if (corretor_id) {
      const { data: destino } = await admin.from("profiles").select("ativo").eq("user_id", corretor_id).maybeSingle();
      if (!destino?.ativo) return json({ error: "Corretor de destino não encontrado ou desativado." }, 400);
    }
    // Atualiza como o próprio usuário: o histórico registra quem transferiu.
    const { data: atualizado, error } = await comoUsuario
      .from("leads").update({ corretor_id }).eq("id", lead_id).select("id").maybeSingle();
    if (error || !atualizado) return json({ error: error?.message ?? "Não foi possível transferir o lead." }, 400);
    transferido = true;
  }

  const { data: lead } = await admin
    .from("leads").select("corretor_id, chatwoot_conversation_id").eq("id", lead_id).maybeSingle();
  if (!lead?.chatwoot_conversation_id) return json({ ok: true, transferido, chatwoot: "sem_conversa" });

  let agentId: number | null = null;
  if (lead.corretor_id) {
    const { data: perfil } = await admin
      .from("profiles").select("chatwoot_agent_id, ativo").eq("user_id", lead.corretor_id).maybeSingle();
    agentId = perfil?.ativo ? perfil.chatwoot_agent_id ?? null : null;
  }
  if (!agentId) {
    await admin.from("leads").update({ chatwoot_atribuicao_pendente: false }).eq("id", lead_id);
    return json({ ok: true, transferido, chatwoot: "sem_agente" });
  }

  const res = await atribuirConversaChatwoot(Number(lead.chatwoot_conversation_id), Number(agentId));
  await admin.from("leads").update({ chatwoot_atribuicao_pendente: !res.ok }).eq("id", lead_id);
  if (!res.ok) {
    console.error("[chatwoot-transferir-lead] falha ao atribuir", lead_id, res.erro);
    return json({ ok: true, transferido, chatwoot: "erro" });
  }
  return json({ ok: true, transferido, chatwoot: "atribuido" });
});
