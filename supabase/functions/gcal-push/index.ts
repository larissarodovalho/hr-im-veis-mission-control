// Publica/atualiza/remove um evento do CRM na agenda Google do responsável.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { getCaller, userScopedClient } from "../_shared/auth.ts";
import { adminClient, formatGoogleCalendarApiError, getValidAccessToken, gcalFetch, TIMEZONE } from "../_shared/google-calendar.ts";

// Só tarefas criadas a partir de 09/11/2026 00:00 (Cuiabá) vão para o Google Agenda.
const TAREFAS_GCAL_CUTOFF = "2026-11-09T04:00:00Z";
type EntityType = "reuniao" | "ligacao" | "visita" | "captacao" | "tarefa";
type Action = "create" | "update" | "delete";

// Cor determinística por usuário criador, alinhada com a paleta da agenda interna.
// Google Calendar aceita colorId de "1" a "11" em eventos.
function colorIdForUser(userId?: string | null): string | undefined {
  if (!userId) return undefined;
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return String((h % 11) + 1);
}


async function buildEventPayload(supa: ReturnType<typeof adminClient>, entity_type: EntityType, entity_id: string) {
  if (entity_type === "reuniao") {
    const { data: r } = await supa.from("reunioes").select("*").eq("id", entity_id).maybeSingle();
    if (!r) return null;
    const start = new Date(r.agendada_para);
    const end = new Date(start.getTime() + (r.duracao_min ?? 60) * 60000);
    let relatedName: string | null = null;
    if (r.conta_id) {
      const { data: conta } = await supa.from("contas").select("nome").eq("id", r.conta_id).maybeSingle();
      relatedName = conta?.nome ?? null;
    } else if (r.lead_id) {
      const { data: lead } = await supa.from("leads").select("nome").eq("id", r.lead_id).maybeSingle();
      relatedName = lead?.nome ?? null;
    }
    const writtenActivity = typeof r.notas === "string" ? r.notas.trim() : "";
    const summary = (typeof r.titulo === "string" ? r.titulo.trim() : "")
      || writtenActivity
      || (relatedName ? `Reunião com ${relatedName}` : "Reunião");
    return {
      ownerUserId: r.corretor_id ?? r.created_by,
      contaId: r.conta_id,
      payload: {
        summary,
        description: [r.notas, r.link ? `Link: ${r.link}` : null].filter(Boolean).join("\n\n"),
        location: r.local || undefined,
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
        colorId: colorIdForUser(r.created_by),
      },
    };
  }
  if (entity_type === "ligacao") {
    const { data: r } = await supa.from("ligacoes").select("*").eq("id", entity_id).maybeSingle();
    if (!r) return null;
    const start = new Date(r.data);
    const end = new Date(start.getTime() + Math.max(15, Math.round((r.duracao_seg ?? 1800) / 60)) * 60000);
    let relatedName: string | null = null;
    if (r.conta_id) {
      const { data: conta } = await supa.from("contas").select("nome").eq("id", r.conta_id).maybeSingle();
      relatedName = conta?.nome ?? null;
    } else if (r.lead_id) {
      const { data: lead } = await supa.from("leads").select("nome").eq("id", r.lead_id).maybeSingle();
      relatedName = lead?.nome ?? null;
    }
    return {
      ownerUserId: r.corretor_id ?? r.created_by,
      contaId: r.conta_id,
      payload: {
        summary: (typeof r.notas === "string" ? r.notas.trim() : "")
          || `Ligação com ${relatedName ?? "cliente"}`,
        description: r.notas || "",
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
        colorId: colorIdForUser(r.created_by),
      },
    };
  }
  if (entity_type === "visita") {
    const { data: r } = await supa.from("visitas").select("*, imoveis(titulo, endereco, cidade)").eq("id", entity_id).maybeSingle();
    if (!r) return null;
    const start = new Date(r.data_visita);
    const end = new Date(start.getTime() + 60 * 60000);
    const im: any = (r as any).imoveis;
    let relatedName: string | null = null;
    if (r.conta_id) {
      const { data: conta } = await supa.from("contas").select("nome").eq("id", r.conta_id).maybeSingle();
      relatedName = conta?.nome ?? null;
    } else if (r.lead_id) {
      const { data: lead } = await supa.from("leads").select("nome").eq("id", r.lead_id).maybeSingle();
      relatedName = lead?.nome ?? null;
    }
    return {
      ownerUserId: r.corretor_id ?? r.created_by,
      contaId: r.conta_id,
      payload: {
        summary: (typeof r.observacoes === "string" ? r.observacoes.trim() : "")
          || `Visita — ${im?.titulo ?? relatedName ?? "Imóvel"}`,
        description: r.observacoes || "",
        location: im ? [im.endereco, im.cidade].filter(Boolean).join(", ") : undefined,
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
        colorId: colorIdForUser(r.created_by),
      },
    };
  }
  if (entity_type === "captacao") {
    const { data: r } = await supa.from("captacoes_imovel").select("*").eq("id", entity_id).maybeSingle();
    if (!r) return null;
    if (!r.data_agendada) return null;
    const start = new Date(r.data_agendada);
    const end = new Date(start.getTime() + 60 * 60000);
    const { data: im } = r.imovel_id
      ? await supa.from("imoveis").select("titulo, endereco, cidade").eq("id", r.imovel_id).maybeSingle()
      : { data: null };
    const { data: conta } = r.conta_id
      ? await supa.from("contas").select("nome").eq("id", r.conta_id).maybeSingle()
      : { data: null };
    return {
      ownerUserId: r.responsavel_id ?? r.created_by,
      contaId: r.conta_id,
      payload: {
        summary: (typeof r.observacoes === "string" ? r.observacoes.trim() : "")
          || `Captação — ${im?.titulo ?? conta?.nome ?? "Imóvel"}`,
        description: r.observacoes || "",
        location: im ? [im.endereco, im.cidade].filter(Boolean).join(", ") : undefined,
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
        colorId: colorIdForUser(r.created_by),
      },
    };
  }
  if (entity_type === "tarefa") {
    const { data: r } = await supa.from("tarefas").select("*").eq("id", entity_id).maybeSingle();
    if (!r || !r.prazo) return null;
    const start = new Date(r.prazo);
    const end = new Date(start.getTime() + 15 * 60000);
    let relatedName: string | null = null;
    let link: string | null = null;
    if (r.conta_id) {
      const { data: conta } = await supa.from("contas").select("nome").eq("id", r.conta_id).maybeSingle();
      relatedName = conta?.nome ?? null;
      link = `https://hrimoveis.com/contas/${r.conta_id}`;
    } else if (r.lead_id) {
      const { data: lead } = await supa.from("leads").select("nome").eq("id", r.lead_id).maybeSingle();
      relatedName = lead?.nome ?? null;
      link = `https://hrimoveis.com/leads/${r.lead_id}`;
    } else if (r.imovel_id) {
      // Lembrete de disponibilidade: identifica o imóvel, sem dados do proprietário.
      const { data: im } = await supa.from("imoveis").select("codigo, titulo").eq("id", r.imovel_id).maybeSingle();
      relatedName = [im?.codigo, im?.titulo].filter(Boolean).join(" · ") || null;
      link = "https://hrimoveis.com/crm/imoveis";
    }
    const ids = [r.created_by, r.responsavel_id].filter(Boolean);
    const nomes = new Map<string, string>();
    if (ids.length) {
      const { data: profs } = await supa.from("profiles").select("user_id, nome").in("user_id", ids);
      for (const p of (profs ?? []) as any[]) if (p.nome) nomes.set(p.user_id, p.nome);
    }
    const criador = r.created_by ? nomes.get(r.created_by) ?? null : null;
    const responsavel = r.responsavel_id ? nomes.get(r.responsavel_id) ?? null : null;
    const quem = responsavel ?? criador;
    const base = `📋 ${r.titulo}${relatedName ? ` — ${relatedName}` : ""}${quem ? ` (${quem})` : ""}`;
    const summary = r.status === "Concluída" ? `[Concluída] ${base}` : base;
    return {
      ownerUserId: r.responsavel_id ?? r.created_by,
      contaId: null,
      payload: {
        summary,
        description: [r.descricao, criador ? `Criada por: ${criador}` : null, responsavel ? `Responsável: ${responsavel}` : null, `Prioridade: ${r.prioridade}`, link ? `Abrir no CRM: ${link}` : null].filter(Boolean).join("\n\n"),
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
        colorId: colorIdForUser(r.created_by),
      },
    };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = await req.json();
    let { entity_type, entity_id, action } = body as { entity_type: EntityType; entity_id: string; action: Action };
    if (!entity_type || !entity_id || !action) throw new Error("payload inválido");
    const TABLES: Record<EntityType, string> = {
      reuniao: "reunioes", ligacao: "ligacoes", visita: "visitas", captacao: "captacoes_imovel", tarefa: "tarefas",
    };
    const table = TABLES[entity_type];
    if (!table || !["create", "update", "delete"].includes(action)) throw new Error("payload inválido");

    const caller = await getCaller(req);
    if (!caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supa = adminClient();

    if (caller.kind === "user") {
      // O registro precisa estar visível para quem chama. Para exclusão, também vale
      // quando o registro já foi apagado do CRM (limpeza do evento no Google).
      const { data: visible } = await userScopedClient(caller.authHeader)
        .from(table).select("id").eq("id", entity_id).maybeSingle();
      let allowed = !!visible;
      if (!allowed && action === "delete") {
        const { data: still } = await supa.from(table).select("id").eq("id", entity_id).maybeSingle();
        allowed = !still;
      }
      if (!allowed) {
        return new Response(JSON.stringify({ error: "Sem acesso a este registro" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (entity_type === "tarefa" && action !== "delete") {
      const { data: t } = await supa.from("tarefas").select("prazo, created_at").eq("id", entity_id).maybeSingle();
      if (t && t.created_at && new Date(t.created_at) < new Date(TAREFAS_GCAL_CUTOFF)) {
        return new Response(JSON.stringify({ ok: true, skipped: "tarefa anterior ao corte" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (t && !t.prazo) action = "delete";
    }

    if (action === "delete") {
      const { data: maps } = await supa.from("google_calendar_sync")
        .select("*").eq("entity_type", entity_type).eq("entity_id", entity_id);
      for (const m of maps ?? []) {
        const conn = await getValidAccessToken(supa, m.user_id);
        if (!conn) continue;
        const calId = (m as any).calendar_id || conn.calendar_id;
        await gcalFetch(conn.access_token, `/calendars/${encodeURIComponent(calId)}/events/${m.google_event_id}`, { method: "DELETE" });
      }
      await supa.from("google_calendar_sync").delete().eq("entity_type", entity_type).eq("entity_id", entity_id);
      return new Response(JSON.stringify({ ok: true, deleted: maps?.length ?? 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const built = await buildEventPayload(supa, entity_type, entity_id);
    if (!built) {
      return new Response(JSON.stringify({ ok: true, skipped: "evento não encontrado" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // atendentes: e-mail do contato da conta (se houver)
    let attendees: { email: string }[] = [];
    if (built.contaId) {
      const { data: conta } = await supa.from("contas").select("email").eq("id", built.contaId).maybeSingle();
      if (conta?.email) attendees.push({ email: conta.email });
    }
    const basePayload = { ...built.payload, extendedProperties: { private: { crm_entity_type: entity_type, crm_entity_id: entity_id } } };
    const fullPayload = attendees.length ? { ...basePayload, attendees } : basePayload;

    // Carrega configuração da agenda compartilhada (se existir)
    const { data: sharedRow } = await supa.from("site_settings")
      .select("value").eq("key", "shared_calendar").maybeSingle();
    const shared = (sharedRow as any)?.value && (sharedRow as any).value.google_calendar_id
      ? {
          google_calendar_id: (sharedRow as any).value.google_calendar_id as string,
          owner_user_id: (sharedRow as any).value.owner_user_id as string,
          push_to_personal: (sharedRow as any).value.push_to_personal !== false,
        }
      : null;

    // Faz push para um destino (calendário pessoal ou compartilhado).
    // Cada destino tem seu próprio registro em google_calendar_sync (chave: user_id, entity_type, entity_id).
    async function pushTo(target_user_id: string, calendar_id: string, access_token: string) {
      const { data: existing } = await supa.from("google_calendar_sync")
        .select("*").eq("user_id", target_user_id)
        .eq("calendar_id", calendar_id)
        .eq("entity_type", entity_type).eq("entity_id", entity_id).maybeSingle();

      let r: Response;
      if (existing) {
        r = await gcalFetch(access_token, `/calendars/${encodeURIComponent(calendar_id)}/events/${existing.google_event_id}`, {
          method: "PATCH", body: JSON.stringify(fullPayload),
        });
      } else {
        r = await gcalFetch(access_token, `/calendars/${encodeURIComponent(calendar_id)}/events?sendUpdates=all`, {
          method: "POST", body: JSON.stringify(fullPayload),
        });
      }
      const ev = await r.json();
      if (!r.ok) throw new Error(formatGoogleCalendarApiError(r.status, ev));

      await supa.from("google_calendar_sync").upsert({
        user_id: target_user_id,
        calendar_id,
        entity_type, entity_id,
        google_event_id: ev.id,
        etag: ev.etag,
        html_link: ev.htmlLink,
        last_synced_at: new Date().toISOString(),
      }, { onConflict: "user_id,calendar_id,entity_type,entity_id" });
      return { eventId: ev.id, htmlLink: ev.htmlLink };
    }

    const results: any = {};

    // 1) push para o responsável (se houver e se push_to_personal não estiver desligado)
    const personalAllowed = !shared || shared.push_to_personal;
    if (personalAllowed && built.ownerUserId) {
      const conn = await getValidAccessToken(supa, built.ownerUserId);
      if (conn) {
        try { results.personal = await pushTo(built.ownerUserId, conn.calendar_id, conn.access_token); }
        catch (e) { results.personal = { error: (e as Error).message }; }
      } else {
        results.personal = { skipped: "responsável sem Google conectado" };
      }
    }

    // 2) push para a agenda compartilhada da equipe (se configurada)
    if (shared) {
      const ownerConn = await getValidAccessToken(supa, shared.owner_user_id);
      if (ownerConn) {
        try { results.shared = await pushTo(shared.owner_user_id, shared.google_calendar_id, ownerConn.access_token); }
        catch (e) { results.shared = { error: (e as Error).message }; }
      } else {
        results.shared = { skipped: "dono da agenda compartilhada precisa reconectar Google" };
      }
    }

    if (!results.personal && !results.shared) {
      return new Response(JSON.stringify({ ok: true, skipped: "nenhum destino disponível" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, ...results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("gcal-push error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
