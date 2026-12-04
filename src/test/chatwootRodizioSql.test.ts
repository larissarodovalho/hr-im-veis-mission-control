// @vitest-environment node
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
let db: PGlite;
const receive = (conversation: number) => db.query<{ result: { corretor_id: string | null; ja_processado: boolean } }>(
  "SELECT public.chatwoot_receber_conversa($1,NULL,$2,'Contato de teste') AS result",
  [conversation, `556699990${conversation.toString().padStart(4, "0")}`],
);
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE TYPE public.app_role AS ENUM ('corretor','admin','gestor','marketing','secretaria');
    CREATE FUNCTION public.telefone_chave(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
    CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,nome text,ativo boolean,participa_rodizio boolean,chatwoot_agent_id bigint,ordem_rodizio integer);
    CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
    CREATE TABLE public.chatwoot_rodizio_estado(id integer PRIMARY KEY,ultimo_corretor_id uuid,ultima_ordem integer,updated_at timestamptz);
    CREATE TABLE public.leads(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,nome text,telefone text,origem text,status text,etapa_funil text,corretor_id uuid,chatwoot_conversation_id bigint,chatwoot_contact_id bigint,chatwoot_atribuicao_pendente boolean,telefone_normalizado text,created_at timestamptz DEFAULT now(),ultima_interacao timestamptz);
    CREATE TABLE public.contas(lead_id_origem uuid,responsavel_id uuid,telefone text,desclassificada boolean,etapa_funil text,updated_at timestamptz);
    CREATE TABLE public.lead_atribuicoes(lead_id uuid,corretor_anterior_id uuid,corretor_novo_id uuid,atribuido_por uuid,motivo text);
  `);
  const previous = readFileSync("drizzle/migrations/0036_chatwoot_lead_para_corretor_da_conta.sql", "utf8");
  await db.exec(previous.slice(previous.indexOf("CREATE OR REPLACE FUNCTION public.chatwoot_receber_conversa")));
  await db.exec(readFileSync("drizzle/migrations/0040_chatwoot_rodizio_apenas_corretores.sql", "utf8"));
}, 30000);
beforeEach(async () => {
  await db.exec("TRUNCATE public.leads,public.contas,public.profiles,public.user_roles,public.chatwoot_rodizio_estado,public.lead_atribuicoes");
  for (const [n, role, active, participates, agent] of [
    [1, "corretor", true, true, 10], [2, "corretor", true, true, 11],
    [3, "admin", true, true, 12], [4, "corretor", false, true, 13],
    [5, "corretor", true, false, 14], [6, "gestor", true, true, 15],
    [7, "corretor", true, true, null],
  ] as const) {
    const id = `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
    await db.query("INSERT INTO public.profiles VALUES($1,$2,$3,$4,$5,$6)", [id, `Pessoa ${n}`, active, participates, agent, n]);
    await db.query("INSERT INTO public.user_roles VALUES($1,$2)", [id, role]);
  }
});
afterAll(async () => { await db?.close(); });
describe("fila real do WhatsApp", () => {
  it("distribui somente entre corretores ativos participantes, excluindo outros cargos e sem agente", async () => {
    const ids = [];
    for (const n of [1, 2, 3, 4]) ids.push((await receive(n)).rows[0]?.result.corretor_id);
    expect(ids).toEqual([a, b, a, b]);
  });
  it("reenvio não duplica contato nem consome outra vez da fila", async () => {
    await receive(1);
    expect((await receive(1)).rows[0]?.result.ja_processado).toBe(true);
    expect((await receive(2)).rows[0]?.result.corretor_id).toBe(b);
    expect((await db.query("SELECT id FROM public.leads")).rows).toHaveLength(2);
  });
  it("sem corretor elegível não distribui para administrador", async () => {
    await db.query("DELETE FROM public.profiles WHERE user_id IN ($1,$2)", [a, b]);
    expect((await receive(1)).rows[0]?.result.corretor_id).toBeNull();
    expect((await db.query("SELECT * FROM public.chatwoot_rodizio_estado")).rows).toHaveLength(0);
  });
});
