// Force subscribe the Page to leadgen field using the META_PAGE_ACCESS_TOKEN's app
import { createClient } from "@supabase/supabase-js";
import { corsHeaders, env, requireAdmin } from "@/lib/edgeAuth.server";

const PAGE_TOKEN = env("META_PAGE_ACCESS_TOKEN") || "";
const GRAPH = "https://graph.facebook.com/v21.0";

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const denied = await requireAdmin(req, corsHeaders);
  if (denied) return denied;

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const supabase = createClient(
    env("SUPABASE_URL")!,
    env("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: claims, error: cErr } = await supabase.auth.getClaims(
    authHeader.replace("Bearer ", ""),
  );
  if (cErr || !claims?.claims) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!PAGE_TOKEN) {
    return new Response(
      JSON.stringify({ ok: false, error: "META_PAGE_ACCESS_TOKEN não configurado" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    // Identify token type. If it's a User token, find the HR Imóveis page and use its Page Access Token.
    const meRes = await fetch(`${GRAPH}/me?fields=id,name&access_token=${encodeURIComponent(PAGE_TOKEN)}`);
    const me = await meRes.json();
    if (!meRes.ok) {
      return new Response(JSON.stringify({ ok: false, step: "me", error: me?.error?.message ?? "Token inválido" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let pageId = me.id as string;
    let pageName = me.name as string;
    let effectiveToken = PAGE_TOKEN;

    // If /me doesn't return an HR Imóveis page (id ending with 99), try /me/accounts
    if (!pageId?.endsWith("99")) {
      const accRes = await fetch(`${GRAPH}/me/accounts?fields=id,name,access_token&access_token=${encodeURIComponent(PAGE_TOKEN)}`);
      const acc = await accRes.json();
      const pages = (acc?.data ?? []) as any[];
      const hr = pages.find((p) => p.id?.endsWith("99")) ?? pages.find((p) => /hr\s*im[oó]veis/i.test(p.name ?? ""));
      if (!hr) {
        return new Response(JSON.stringify({ ok: false, step: "find_page", error: "Página HR Imóveis não encontrada nas contas do token" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      pageId = hr.id;
      pageName = hr.name;
      effectiveToken = hr.access_token;
    }

    // Force subscribe to leadgen
    const subUrl = `${GRAPH}/${pageId}/subscribed_apps?subscribed_fields=leadgen&access_token=${encodeURIComponent(effectiveToken)}`;
    const subRes = await fetch(subUrl, { method: "POST" });
    const sub = await subRes.json();

    // Re-read subscribed apps to confirm
    const checkRes = await fetch(`${GRAPH}/${pageId}/subscribed_apps?access_token=${encodeURIComponent(effectiveToken)}`);
    const check = await checkRes.json();
    const apps = (check?.data ?? []) as any[];
    const leadgen_subscribed = apps.some((a) => (a.subscribed_fields ?? []).includes("leadgen"));

    return new Response(
      JSON.stringify({
        ok: subRes.ok && leadgen_subscribed,
        page_id: pageId,
        page_name: pageName,
        subscribe_response: sub,
        subscribed_apps: apps.map((a) => ({
          app_id: a.id,
          name: a.name,
          subscribed_fields: a.subscribed_fields ?? [],
        })),
        leadgen_subscribed,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
}
