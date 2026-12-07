// Executes the deployed SQL itself against PostgreSQL, not a duplicated selector.
// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const brokerA = "00000000-0000-4000-8000-000000000001";
const brokerB = "00000000-0000-4000-8000-000000000002";
const admin = "00000000-0000-4000-8000-000000000003";
const inactive = "00000000-0000-4000-8000-000000000004";
const outside = "00000000-0000-4000-8000-000000000005";
let db: PGlite;
const submit = (id = crypto.randomUUID()) => db.query(
  "SELECT public.site_receber_contato($1,'Teste Contato','66999990000',NULL,'Mensagem','casas')",
  [id],
);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.crm_user_is_active() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.active',true),'true') != 'false' $$;
    CREATE FUNCTION public.telefone_chave(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'\\D','','g') $$;
    CREATE TYPE public.app_role AS ENUM ('corretor','admin','gestor','marketing','secretaria');
    CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,nome text,ativo boolean,participa_rodizio boolean,chatwoot_agent_id bigint,ordem_rodizio integer);
    CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
    CREATE TABLE public.chatwoot_rodizio_estado(id integer PRIMARY KEY,ultimo_corretor_id uuid,ultima_ordem integer,updated_at timestamptz);
    CREATE TABLE public.leads(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,nome text,telefone text,email text,observacoes text,origem text,status text,etapa_funil text,tags text[],corretor_id uuid,created_by uuid,telefone_normalizado text,created_at timestamptz DEFAULT now());
    CREATE TABLE public.lead_atribuicoes(lead_id uuid,corretor_anterior_id uuid,corretor_novo_id uuid,atribuido_por uuid,motivo text);
  `);
  await db.exec(readFileSync("drizzle/migrations/0039_site_contato_rodizio_corretores.sql", "utf8"));
}, 30000);

beforeEach(async () => {
  await db.exec(`TRUNCATE public.leads,public.lead_atribuicoes,public.chatwoot_rodizio_estado,public.profiles,public.user_roles;
    SELECT set_config('test.uid','',false),set_config('test.active','true',false);`);
  for (const [id, role, active, participates, order] of [
    [brokerA, "corretor", true, true, 1], [brokerB, "corretor", true, true, 3],
    [admin, "admin", true, true, 2], [inactive, "corretor", false, true, 4],
    [outside, "corretor", true, false, 5],
  ] as const) {
    await db.query("INSERT INTO public.profiles VALUES($1,$2,$3,$4,10,$5)", [id, `Pessoa ${order}`, active, participates, order]);
    await db.query("INSERT INTO public.user_roles VALUES($1,$2)", [id, role]);
  }
});
afterAll(async () => { await db?.close(); });

describe("contatos do site entram somente para corretores do rodízio", () => {
  it("pula administrador participante, alterna corretores e volta ao primeiro", async () => {
    await submit(); await submit(); await submit();
    const { rows } = await db.query<{ corretor_id: string }>("SELECT corretor_id FROM public.leads ORDER BY created_at,id");
    expect(rows.map((r) => r.corretor_id).sort()).toEqual([brokerA, brokerA, brokerB].sort());
    const state = await db.query<{ ultimo_corretor_id: string }>("SELECT ultimo_corretor_id FROM public.chatwoot_rodizio_estado");
    expect(state.rows[0]?.ultimo_corretor_id).toBe(brokerA);
  });
  it("não atribui a inativos nem a corretores fora do rodízio", async () => {
    await db.query("DELETE FROM public.profiles WHERE user_id IN ($1,$2)", [brokerA, brokerB]);
    await expect(submit()).rejects.toThrow("Nenhum corretor disponível");
    expect((await db.query("SELECT * FROM public.leads")).rows).toHaveLength(0);
  });
  it("reenvio não duplica lead nem avança a fila e registra a atribuição", async () => {
    const id = crypto.randomUUID(); await submit(id); await submit(id);
    const { rows } = await db.query<{ corretor_id: string; origem: string; etapa_funil: string; created_by: string | null }>("SELECT * FROM public.leads");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ corretor_id: brokerA, origem: "Formulário Site", etapa_funil: "Novo Lead", created_by: null });
    const history = await db.query("SELECT motivo,corretor_novo_id FROM public.lead_atribuicoes");
    expect(history.rows).toEqual([{ motivo: "rodizio", corretor_novo_id: brokerA }]);
  });
  it("preserva a autoria autenticada sem permitir escolher outro responsável", async () => {
    await db.query("SELECT set_config('test.uid',$1,false)", [admin]);
    await submit();
    expect((await db.query("SELECT created_by,corretor_id FROM public.leads")).rows).toEqual([{ created_by: admin, corretor_id: brokerA }]);
  });
  it("bloqueia usuário desativado", async () => {
    await db.query("SELECT set_config('test.uid',$1,false),set_config('test.active','false',false)", [admin]);
    await expect(submit()).rejects.toThrow("Usuário desativado");
  });
  it("rejeita dados inválidos sem avançar a fila", async () => {
    await expect(db.query("SELECT public.site_receber_contato($1,'A','abc')", [crypto.randomUUID()])).rejects.toThrow("Confira os dados");
    expect((await db.query("SELECT * FROM public.chatwoot_rodizio_estado")).rows).toHaveLength(0);
  });
});