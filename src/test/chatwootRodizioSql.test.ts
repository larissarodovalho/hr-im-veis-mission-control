// @vitest-environment node
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";

const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const ORIGEM_SQL = process.env["ORIGEM_SQL"] ?? readdirSync("drizzle/migrations").filter((f) => f.endsWith("chatwoot_origem_site.sql")).map((f) => `drizzle/migrations/${f}`)[0]!;
const REABRIR_SQL = readdirSync("drizzle/migrations").filter((f) => f.endsWith("chatwoot_reabrir_atendimento.sql")).map((f) => `drizzle/migrations/${f}`)[0]!;
let db: PGlite;
const receive = (conversation: number) => db.query<{ result: { corretor_id: string | null; ja_processado: boolean } }>(
  "SELECT public.chatwoot_receber_conversa($1,NULL,$2,'Contato de teste') AS result",
  [conversation, `556699990${conversation.toString().padStart(4, "0")}`],
);
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TYPE public.app_role AS ENUM ('corretor','admin','gestor','marketing','secretaria');
    CREATE FUNCTION public.telefone_chave(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
    CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,nome text,ativo boolean,participa_rodizio boolean,chatwoot_agent_id bigint,ordem_rodizio integer);
    CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
    CREATE TABLE public.chatwoot_rodizio_estado(id integer PRIMARY KEY,ultimo_corretor_id uuid,ultima_ordem integer,updated_at timestamptz);
    CREATE TABLE public.leads(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,nome text,telefone text,origem text,status text,etapa_funil text,corretor_id uuid,chatwoot_conversation_id bigint,chatwoot_contact_id bigint,chatwoot_atribuicao_pendente boolean,telefone_normalizado text,created_at timestamptz DEFAULT now(),ultima_interacao timestamptz,observacoes text,imovel_interesse text,data_entrada timestamptz DEFAULT now());
    CREATE TABLE public.contas(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,lead_id_origem uuid,responsavel_id uuid,telefone text,desclassificada boolean,etapa_funil text,updated_at timestamptz);
    CREATE TABLE public.lead_atribuicoes(lead_id uuid,corretor_anterior_id uuid,corretor_novo_id uuid,atribuido_por uuid,motivo text);
  `);
  const previous = readFileSync("drizzle/migrations/0036_chatwoot_lead_para_corretor_da_conta.sql", "utf8");
  await db.exec(previous.slice(previous.indexOf("CREATE OR REPLACE FUNCTION public.chatwoot_receber_conversa")));
  await db.exec(readFileSync("drizzle/migrations/0040_chatwoot_rodizio_apenas_corretores.sql", "utf8"));
  await db.exec(readFileSync(ORIGEM_SQL, "utf8"));
  await db.exec(readFileSync(REABRIR_SQL, "utf8"));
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
  it("contato do site grava origem e imóvel no cadastro novo e anota no cadastro existente sem duplicar", async () => {
    const site = (conversa: number, origem: string | null, imovel: string | null) => db.query(
      "SELECT public.chatwoot_receber_conversa($1,NULL,$2,'Maria Silva',$3,$4)", [conversa, "5566999900001", origem, imovel]);
    const lead = async () => (await db.query<{ observacoes: string | null; imovel_interesse: string | null; corretor_id: string }>(
      "SELECT observacoes, imovel_interesse, corretor_id FROM public.leads")).rows;

    await site(1, "página do imóvel HR-0191 · Casa Carpe Diem", "HR-0191 · Casa Carpe Diem");
    let linhas = await lead();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.observacoes).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2} · Contato pelo WhatsApp do site — página do imóvel HR-0191 · Casa Carpe Diem$/);
    expect(linhas[0]?.imovel_interesse).toBe("HR-0191 · Casa Carpe Diem");

    // Segundo evento da mesma mensagem: nada é anotado de novo.
    await site(1, "página do imóvel HR-0191 · Casa Carpe Diem", "HR-0191 · Casa Carpe Diem");
    // Mensagem comum da conversa, sem origem: nada muda.
    await site(1, null, null);
    expect((await lead())[0]?.observacoes?.split("\n")).toHaveLength(1);

    // Novo contato pelo site, de outra página: mesmo cadastro e corretor, nova linha, imóvel preservado.
    await site(1, "página Casas", null);
    linhas = await lead();
    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.corretor_id).toBe(a);
    expect(linhas[0]?.observacoes?.split("\n")).toHaveLength(2);
    expect(linhas[0]?.observacoes).toMatch(/Contato pelo WhatsApp do site — página Casas$/);
    expect(linhas[0]?.imovel_interesse).toBe("HR-0191 · Casa Carpe Diem");
  });
  describe("cliente que chama de novo", () => {
    const fone = "5566999900001";
    const chama = async (conversa: number) => (await db.query<{ r: { lead_id: string; corretor_id: string | null; criado: boolean; rodizio: boolean; reaberto: boolean; motivo: string; atribuir: boolean } }>(
      "SELECT public.chatwoot_receber_conversa($1,NULL,$2,'Maria') AS r", [conversa, fone])).rows[0]!.r;
    const leads = async () => (await db.query<{ id: string; etapa_funil: string; corretor_id: string | null; reaberto_em: string | null; conta_id: string | null; observacoes: string | null }>(
      "SELECT id, etapa_funil, corretor_id, reaberto_em, conta_id, observacoes FROM public.leads")).rows;
    const conta = (leadOrigem: string | null, responsavel: string | null, etapa = "contato_estabelecido") => db.query<{ id: string }>(
      "INSERT INTO public.contas(lead_id_origem,responsavel_id,telefone,etapa_funil,updated_at) VALUES($1,$2,$3,$4,now()) RETURNING id", [leadOrigem, responsavel, "+" + fone, etapa]);

    it("lead aberto volta para Novo Lead a cada mensagem, com o mesmo corretor e sem gastar a fila", async () => {
      const primeiro = await chama(1);
      expect(primeiro.corretor_id).toBe(a);
      await db.query("UPDATE public.leads SET etapa_funil='Conversa Ativa', data_entrada=now() - interval '5 days'");
      const de_novo = await chama(1);
      expect(de_novo).toMatchObject({ lead_id: primeiro.lead_id, corretor_id: a, reaberto: true, rodizio: false, criado: false });
      const l = await leads();
      expect(l).toHaveLength(1);
      expect(l[0]).toMatchObject({ etapa_funil: "Novo Lead", corretor_id: a, reaberto_em: null });
      expect(l[0]?.observacoes).toMatch(/Cliente chamou novamente pelo WhatsApp/);
      expect((await db.query<{ recente: boolean }>("SELECT data_entrada > now() - interval '1 minute' AS recente FROM public.leads")).rows[0]?.recente).toBe(true);
      // Segundo evento da mesma mensagem: nada muda nem é anotado de novo
      expect((await chama(1)).reaberto).toBe(false);
      expect((await leads())[0]?.observacoes?.split("\n")).toHaveLength(1);
      // Outro cliente continua recebendo o próximo da fila
      expect((await receive(2)).rows[0]?.result.corretor_id).toBe(b);
    });

    it("lead Perdido volta para Novo Lead com o corretor que já tinha", async () => {
      await chama(1);
      // A tabela de teste não tem o gatilho que normaliza o telefone
      await db.query("UPDATE public.leads SET etapa_funil='Perdido', telefone_normalizado=$1", [fone]);
      expect(await chama(9)).toMatchObject({ corretor_id: a, reaberto: true, rodizio: false });
      expect((await leads())[0]?.etapa_funil).toBe("Novo Lead");
    });

    it("quem já virou conta reaparece no lead original, com o responsável da conta e sem cadastro novo", async () => {
      const original = await chama(1); // corretor a
      await db.query("UPDATE public.leads SET etapa_funil='Conversa Ativa'");
      const c = (await conta(original.lead_id, b)).rows[0]!;
      const volta = await chama(2); // conversa nova no Chatwoot
      expect(volta).toMatchObject({ lead_id: original.lead_id, corretor_id: b, criado: false, rodizio: false, reaberto: true, motivo: "conta", atribuir: true });
      const l = await leads();
      expect(l).toHaveLength(1);
      expect(l[0]).toMatchObject({ etapa_funil: "Novo Lead", corretor_id: b, conta_id: c.id });
      expect(l[0]?.reaberto_em).not.toBeNull();
      // A conta continua como estava
      expect((await db.query("SELECT etapa_funil, lead_id_origem FROM public.contas")).rows).toEqual([{ etapa_funil: "contato_estabelecido", lead_id_origem: original.lead_id }]);
    });

    it("lead convertido que já estava em Novo Lead também reaparece", async () => {
      const original = await chama(1);
      await conta(original.lead_id, a);
      expect((await chama(1)).reaberto).toBe(true);
      expect((await leads())[0]?.reaberto_em).not.toBeNull();
    });

    it("conta que nunca foi lead gera um lead ligado a ela, com o responsável da conta mesmo fora da fila", async () => {
      const gestor = "00000000-0000-4000-8000-000000000006";
      const c = (await conta(null, gestor, "contato_cancelado")).rows[0]!;
      const r = await chama(1);
      expect(r).toMatchObject({ corretor_id: gestor, criado: true, rodizio: false, motivo: "conta" });
      const l = await leads();
      expect(l[0]).toMatchObject({ etapa_funil: "Novo Lead", conta_id: c.id });
      expect(l[0]?.reaberto_em).not.toBeNull();
      expect((await db.query("SELECT lead_id_origem FROM public.contas")).rows).toEqual([{ lead_id_origem: null }]);
      expect((await db.query("SELECT * FROM public.chatwoot_rodizio_estado")).rows).toHaveLength(0);
    });

    it("responsável desativado: o cliente vai para o rodízio", async () => {
      const inativo = "00000000-0000-4000-8000-000000000004";
      await conta(null, inativo);
      expect(await chama(1)).toMatchObject({ corretor_id: a, rodizio: true, motivo: "rodizio" });
      await db.query("UPDATE public.profiles SET ativo=false WHERE user_id=$1", [a]);
      await db.query("DELETE FROM public.contas");
      await db.query("UPDATE public.leads SET etapa_funil='Em Contato'");
      expect(await chama(1)).toMatchObject({ corretor_id: b, rodizio: true, reaberto: true });
    });
  });
});
