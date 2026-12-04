// Autenticação/autorização das funções de servidor (mesmas regras de supabase/functions/_shared/auth.ts).
import { createClient } from "@supabase/supabase-js";

export function env(name: string): string | undefined {
  if (name === "SUPABASE_ANON_KEY") return process.env["SUPABASE_ANON_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];
  return process.env[name];
}

export const corsHeaders: Record<string, string> = {};

export type Caller = { kind: "service" } | { kind: "user"; userId: string; authHeader: string };

export async function getCaller(req: Request): Promise<Caller | null> {
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceKey && token === serviceKey) return { kind: "service" };
  const client = createClient(env("SUPABASE_URL")!, env("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  const userId = data.user?.id;
  if (error || !userId || !(await isUserActive(userId))) return null;
  return { kind: "user", userId, authHeader };
}

/** Server-side status check: never infer access from user-editable metadata. */
export async function isUserActive(userId: string): Promise<boolean> {
  const admin = adminClient();
  const { data, error } = await admin.from("profiles").select("ativo").eq("user_id", userId).maybeSingle();
  return !error && data?.ativo === true;
}

function adminClient() {
  return createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function userHasRole(userId: string, roles: string[]) {
  if (!(await isUserActive(userId))) return false;
  const { data } = await adminClient().from("user_roles").select("role").eq("user_id", userId).in("role", roles);
  return (data ?? []).length > 0;
}

/** Retorna uma Response 401/403 quando o chamador não é admin; null quando autorizado. */
export async function requireAdmin(req: Request, headers: Record<string, string>): Promise<Response | null> {
  const caller = await getCaller(req);
  const h = { ...headers, "Content-Type": "application/json" };
  if (!caller) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: h });
  if (caller.kind === "service") return null;
  if (!(await userHasRole(caller.userId, ["admin"]))) {
    return new Response(JSON.stringify({ error: "Acesso restrito a administradores" }), { status: 403, headers: h });
  }
  return null;
}

/** Executa um handler no formato Request→Response com o cabeçalho de autenticação da chamada atual. */
export async function executar(
  handler: (req: Request) => Promise<Response>,
  authorization: string | undefined,
  data?: unknown,
): Promise<any> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authorization) headers["Authorization"] = authorization;
  const res = await handler(new Request("http://interno/", { method: "POST", headers, body: JSON.stringify(data ?? {}) }));
  const corpo = await res.json().catch(() => null);
  if (!res.ok) throw new Error(corpo?.error ?? `Falha (${res.status})`);
  return corpo;
}
