// Envia e-mail aos usuários que ativaram "Receber e-mail de novos leads" quando
// um lead é inserido. Acionada pelo trigger trg_notify_new_lead via pg_net.
import { trySendLoggedEmail } from '../_shared/send-logged-email.ts'
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = req.headers.get("Authorization");
  if (auth !== `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const parsed = z.object({ lead_id: z.string().uuid() }).safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "lead_id obrigatório" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { lead_id } = parsed.data;
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Configuração de envio indisponível");
    const supabase = createClient(url, key);

    const { data: lead } = await supabase
      .from("leads")
      .select("id, nome, telefone, email, origem, observacoes, corretor_id")
      .eq("id", lead_id)
      .maybeSingle();

    if (!lead) {
      return new Response(JSON.stringify({ error: "lead não encontrado" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: recipients } = await supabase
      .from("profiles")
      .select("user_id, email, nome")
      .eq("notify_new_leads", true)
      .eq("ativo", true);

    const { data: roles, error: rolesError } = await supabase.from("user_roles")
      .select("user_id, role").in("role", ["admin", "gestor", "marketing"]);
    if (rolesError) throw rolesError;
    const privileged = new Set((roles ?? []).map((r) => r.user_id));
    const list = (recipients ?? []).filter((p) => p.email && (p.user_id === lead.corretor_id || privileged.has(p.user_id)));
    if (list.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const interest = (lead.observacoes || "").match(/Intenção:\s*([^\n]+)/i)?.[1]?.trim() || "—";
    const baseUrl = Deno.env.get("PUBLIC_APP_URL")
      || "https://id-preview--9ba329fa-bc86-4fa7-8521-f11e9da54abe.lovable.app";
    const leadUrl = `${baseUrl.replace(/\/$/, "")}/leads/${lead.id}`;

    const results: any[] = [];
    for (const r of list) {
      if (!r.email) continue;
      const { error } = await trySendLoggedEmail("new-lead-alert", r.email, {
          idempotencyKey: `new-lead-${lead.id}-${r.user_id}`,
          templateData: {
            leadName: lead.nome || "Novo lead",
            leadPhone: lead.telefone || "—",
            leadEmail: lead.email || "—",
            origem: lead.origem || "—",
            fonte: lead.origem || "—",
            interest,
            leadUrl,
          },
        });
      results.push({ to: r.email, ok: !error, error: error?.message });
    }

    return new Response(JSON.stringify({ ok: true, sent: results.length, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("notify-new-lead error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "erro" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
