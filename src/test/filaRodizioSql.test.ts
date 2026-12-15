// @vitest-environment node
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { cotaDoDia, diasParaConcluir, listaDaConta, montarClientesFila, participantesDaFila, rotuloBase } from "@/lib/filaRodizio";

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
const a = id(1);
const b = id(2);
const gestora = id(6);
const SQLS = readdirSync("drizzle/migrations").filter((f) => /fila_rodizio_(clientes|participantes|responsavel_conta|listas)\.sql$/.test(f)).sort().map((f) => `drizzle/migrations/${f}`);
const hans = id(3);
// 14/12/2026 é segunda-feira; 12:30 UTC = 08:30 em Cuiabá
const SEGUNDA = "2026-12-14T12:30:00Z";
const TERCA = "2026-12-15T12:30:00Z";
const SABADO = "2026-12-19T12:30:00Z";
let db: PGlite;

const como = (uid: string | null) => db.query("SELECT set_config('test.uid', $1, false)", [uid ?? ""]);
const importar = async (clientes: object[], lista = "Base 2026") =>
  (await db.query<{ r: { importadas: number; duplicadas: number; nomes_duplicados: string[]; invalidas: number } }>(
    "SELECT public.fila_rodizio_importar($1, $2::jsonb) AS r", [lista, JSON.stringify(clientes)])).rows[0]!.r;
const liberar = async (quando: string) =>
  (await db.query<{ r: { liberados: number; motivo?: string } }>("SELECT public.fila_rodizio_liberar($1::timestamptz) AS r", [quando])).rows[0]!.r;
const clientes = (n: number, inicio = 0) => Array.from({ length: n }, (_, i) => ({
  nome: `Cliente ${inicio + i + 1}`, telefone: `(66) 99${(100000 + inicio + i).toString()}0`,
}));
const leads = async () => (await db.query<{ nome: string; corretor_id: string; etapa_funil: string; origem: string; conta_id: string | null; reaberto_em: string | null }>(
  "SELECT l.nome, l.corretor_id, l.etapa_funil, l.origem, l.conta_id, l.reaberto_em FROM public.leads l LEFT JOIN public.fila_rodizio_itens i ON i.lead_id = l.id ORDER BY i.posicao")).rows;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE TYPE public.app_role AS ENUM ('corretor','admin','gestor','marketing','secretaria');
    CREATE FUNCTION public.telefone_chave(text) RETURNS text LANGUAGE sql AS $$ SELECT nullif(regexp_replace(coalesce($1,''),'[^0-9]','','g'), '') $$;
    CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,nome text,ativo boolean,participa_rodizio boolean,chatwoot_agent_id bigint,ordem_rodizio integer);
    CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
    CREATE FUNCTION public.has_role(uuid, public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = $1 AND role = $2) $$;
    CREATE FUNCTION public.crm_user_is_active() RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE TABLE public.contas(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,nome text NOT NULL,tipo text,documento text,email text,telefone text,endereco text,observacoes text,tags text[],categoria text,data_entrada_carteira timestamptz,created_by uuid,responsavel_id uuid);
    CREATE TABLE public.leads(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,nome text,telefone text,email text,origem text,status text,etapa_funil text,corretor_id uuid,observacoes text,data_entrada timestamptz,ultima_interacao timestamptz,conta_id uuid,reaberto_em timestamptz,created_by uuid,telefone_normalizado text,created_at timestamptz DEFAULT now());
    CREATE FUNCTION public.leads_tel() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.telefone_normalizado := public.telefone_chave(NEW.telefone); RETURN NEW; END $$;
    CREATE TRIGGER leads_tel BEFORE INSERT OR UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.leads_tel();
    CREATE TABLE public.lead_atribuicoes(lead_id uuid,corretor_anterior_id uuid,corretor_novo_id uuid,atribuido_por uuid,motivo text);
  `);
  for (const f of SQLS) await db.exec(readFileSync(f, "utf8"));
}, 30000);

beforeEach(async () => {
  await db.exec("TRUNCATE public.fila_rodizio_itens,public.leads,public.contas,public.profiles,public.user_roles,public.lead_atribuicoes CASCADE");
  await db.exec("UPDATE public.fila_rodizio_config SET ativa = true, quantidade_dia = 5, por_corretor = false, dias_semana = '{1,2,3,4,5}', ultimo_corretor_id = NULL, participantes_extras = '{}'");
  for (const [n, role, active, participates, agent] of [
    [1, "corretor", true, true, 10], [2, "corretor", true, true, 11],
    [3, "admin", true, true, 12], [4, "corretor", false, true, 13],
    [5, "corretor", true, false, 14], [6, "gestor", true, false, 15],
  ] as const) {
    await db.query("INSERT INTO public.profiles VALUES($1,$2,$3,$4,$5,$6)", [id(n), `Pessoa ${n}`, active, participates, agent, n]);
    await db.query("INSERT INTO public.user_roles VALUES($1,$2)", [id(n), role]);
  }
  await como(gestora);
});
afterAll(async () => { await db?.close(); });

describe("lista de clientes liberada aos poucos para o rodízio", () => {
  it("cadastra toda a lista em Contas e deixa todos aguardando na fila", async () => {
    const r = await importar(clientes(12));
    expect(r).toMatchObject({ importadas: 12, duplicadas: 0, invalidas: 0 });
    expect((await db.query("SELECT 1 FROM public.contas WHERE categoria = 'carteira' AND 'Base 2026' = ANY(tags)")).rows).toHaveLength(12);
    expect((await db.query("SELECT 1 FROM public.fila_rodizio_itens WHERE liberado_em IS NULL")).rows).toHaveLength(12);
    expect(await leads()).toHaveLength(0);
  });

  it("libera 5 por dia em Novo Lead, alternando entre os corretores ativos do rodízio", async () => {
    await importar(clientes(12));
    expect((await liberar(SEGUNDA)).liberados).toBe(5);
    const dia1 = await leads();
    expect(dia1.map((l) => l.nome)).toEqual(["Cliente 1", "Cliente 2", "Cliente 3", "Cliente 4", "Cliente 5"]);
    expect(dia1.map((l) => l.corretor_id)).toEqual([a, b, a, b, a]);
    expect(dia1.every((l) => l.etapa_funil === "Novo Lead" && l.origem === "lista" && l.conta_id && l.reaberto_em)).toBe(true);
    // A conta passa para o corretor que recebeu o cliente
    expect((await db.query<{ responsavel_id: string }>("SELECT responsavel_id FROM public.contas WHERE nome = 'Cliente 2'")).rows[0]?.responsavel_id).toBe(b);
    expect((await db.query("SELECT 1 FROM public.lead_atribuicoes WHERE motivo = 'rodizio'")).rows).toHaveLength(5);

    // No dia seguinte a fila continua de onde parou
    expect((await liberar(TERCA)).liberados).toBe(5);
    expect((await leads()).slice(5).map((l) => l.corretor_id)).toEqual([b, a, b, a, b]);
    expect((await db.query("SELECT 1 FROM public.fila_rodizio_itens WHERE liberado_em IS NULL")).rows).toHaveLength(2);
  });

  it("repetir a liberação no mesmo dia não passa de 5", async () => {
    await importar(clientes(12));
    await liberar(SEGUNDA);
    expect((await liberar("2026-12-14T18:00:00Z")).liberados).toBe(0);
    expect(await leads()).toHaveLength(5);
  });

  it("não libera fora dos dias configurados nem com a fila pausada", async () => {
    await importar(clientes(6));
    expect(await liberar(SABADO)).toMatchObject({ liberados: 0, motivo: "sem_liberacao_neste_dia" });
    await db.exec("UPDATE public.fila_rodizio_config SET ativa = false");
    expect(await liberar(SEGUNDA)).toMatchObject({ liberados: 0, motivo: "pausada" });
    expect(await leads()).toHaveLength(0);
  });

  it("no modo por corretor, cada corretor da fila recebe a quantidade do dia", async () => {
    await db.exec("UPDATE public.fila_rodizio_config SET por_corretor = true");
    await importar(clientes(12));
    expect((await liberar(SEGUNDA)).liberados).toBe(10);
    const l = await leads();
    expect(l.filter((x) => x.corretor_id === a)).toHaveLength(5);
    expect(l.filter((x) => x.corretor_id === b)).toHaveLength(5);
  });

  it("pessoa incluída só para as listas recebe a mesma quantidade, depois dos corretores do rodízio", async () => {
    await db.query("UPDATE public.fila_rodizio_config SET por_corretor = true, participantes_extras = $1::uuid[]", [[hans, gestora, id(4)]]);
    await importar(clientes(25));
    // Jorge, Douglas + 2 incluídos ativos (o desativado não conta): 4 x 5
    expect((await liberar(SEGUNDA)).liberados).toBe(20);
    const l = await leads();
    expect(l.slice(0, 4).map((x) => x.corretor_id)).toEqual([a, b, hans, gestora]);
    for (const quem of [a, b, hans, gestora]) expect(l.filter((x) => x.corretor_id === quem)).toHaveLength(5);
  });

  it("sem corretor no rodízio ninguém é liberado", async () => {
    await db.exec("UPDATE public.profiles SET participa_rodizio = false");
    await importar(clientes(3));
    expect(await liberar(SEGUNDA)).toMatchObject({ liberados: 0, motivo: "sem_corretor_no_rodizio" });
  });

  it("ao voltar para a conta ou ser transferido, o corretor do lead vira responsável e a conta mantém criador e marcador", async () => {
    await importar(clientes(2));
    await liberar(SEGUNDA);
    const conta = async (nome: string) => (await db.query<{ responsavel_id: string; created_by: string; tags: string[] }>(
      "SELECT responsavel_id, created_by, tags FROM public.contas WHERE nome = $1", [nome])).rows[0]!;
    expect((await conta("Cliente 1")).responsavel_id).toBe(a);

    // Transferência do lead para outro corretor leva a conta junto
    await db.query("UPDATE public.leads SET corretor_id = $1 WHERE nome = 'Cliente 1'", [b]);
    expect(await conta("Cliente 1")).toEqual({ responsavel_id: b, created_by: gestora, tags: ["carteira", "Base 2026"] });

    // Conta que ficou com outra pessoa volta para o corretor do lead quando ele devolve o cliente para a conta
    await db.query("UPDATE public.contas SET responsavel_id = $1 WHERE nome = 'Cliente 2'", [gestora]);
    await db.exec("UPDATE public.leads SET reaberto_em = NULL WHERE nome = 'Cliente 2'");
    expect(await conta("Cliente 2")).toEqual({ responsavel_id: b, created_by: gestora, tags: ["carteira", "Base 2026"] });
  });

  it("conta que não veio de lista liberada não muda de responsável com o lead", async () => {
    const { rows } = await db.query<{ id: string }>("INSERT INTO public.contas(nome, responsavel_id, created_by) VALUES('Fora da lista', $1, $1) RETURNING id", [gestora]);
    await db.query("INSERT INTO public.leads(nome, corretor_id, conta_id, reaberto_em) VALUES('Fora da lista', $1, $2, now())", [a, rows[0]!.id]);
    await db.query("UPDATE public.leads SET corretor_id = $1, reaberto_em = NULL WHERE nome = 'Fora da lista'", [b]);
    expect((await db.query<{ responsavel_id: string }>("SELECT responsavel_id FROM public.contas WHERE nome = 'Fora da lista'")).rows[0]?.responsavel_id).toBe(gestora);
  });

  it("informa só os nomes das listas, para o selo da conta", async () => {
    await importar(clientes(2));
    await importar(clientes(1, 50), "HR Imóveis");
    const listas = (await db.query<{ l: string[] }>("SELECT public.fila_rodizio_listas() AS l")).rows[0]!.l;
    expect(listas).toEqual(["Base 2026", "HR Imóveis"]);
    expect(listaDaConta(["carteira", "HR Imóveis"], listas)).toBe("HR Imóveis");
    expect(rotuloBase("HR Imóveis")).toBe("Base HR Imóveis");
    expect(listaDaConta(["carteira", "hr-imoveis", "dono:hans-rodovalho"], listas)).toBeNull();
  });

  it("quem já é conta não é duplicado, e linha sem contato fica de fora", async () => {
    await importar(clientes(2));
    const r = await importar([...clientes(3), { nome: "Sem contato" }, { nome: "Com e-mail", email: "a@b.com" }]);
    expect(r).toMatchObject({ importadas: 2, duplicadas: 2, invalidas: 1 });
    expect(r.nomes_duplicados).toEqual(["Cliente 1", "Cliente 2"]);
    expect((await db.query("SELECT 1 FROM public.contas")).rows).toHaveLength(4);
  });

  it("cliente que já tem lead com corretor ativo volta para o mesmo corretor, sem duplicar", async () => {
    await db.query("INSERT INTO public.leads(nome, telefone, etapa_funil, corretor_id, origem) VALUES('Cliente 1', '66991000000', 'Em Contato', $1, 'whatsapp')", [b]);
    await importar(clientes(1));
    await liberar(SEGUNDA);
    const l = await leads();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ corretor_id: b, etapa_funil: "Novo Lead" });
  });

  it("só administradores e gestores importam listas", async () => {
    await como(a);
    await expect(importar(clientes(1))).rejects.toThrow(/administradores e gestores/);
  });
});

describe("leitura da planilha e previsão da fila", () => {
  it("monta os clientes na ordem do arquivo e ignora linha sem nome", () => {
    const r = montarClientesFila(
      [{ Cliente: " Ana ", Celular: 66999990000 }, { Cliente: "", Celular: "1" }, { Cliente: "Bia", Celular: "" }],
      { nome: "Cliente", telefone: "Celular" },
    );
    expect(r.map((c) => [c.nome, c.telefone])).toEqual([["Ana", "66999990000"], ["Bia", null]]);
  });
  it("lista quem recebe: fila do WhatsApp e depois os incluídos ativos", () => {
    const p = (user_id: string, extra: object = {}) => ({
      user_id, nome: user_id, ativo: true, participa_rodizio: false, chatwoot_agent_id: null, ordem_rodizio: null, corretor: false, ...extra,
    });
    const r = participantesDaFila([
      p("larissa"), p("hans"), p("inativo", { ativo: false }), p("outro"),
      p("douglas", { participa_rodizio: true, chatwoot_agent_id: 2, ordem_rodizio: 2, corretor: true }),
      p("jorge", { participa_rodizio: true, chatwoot_agent_id: 1, ordem_rodizio: 1, corretor: true }),
    ], ["larissa", "hans", "inativo", "jorge"]);
    expect(r).toEqual([
      { user_id: "jorge", extra: false }, { user_id: "douglas", extra: false },
      { user_id: "hans", extra: true }, { user_id: "larissa", extra: true },
    ]);
  });
  it("calcula a quantidade do dia e os dias até esvaziar a fila", () => {
    expect(cotaDoDia({ quantidade_dia: 5, por_corretor: false }, 3)).toBe(5);
    expect(cotaDoDia({ quantidade_dia: 5, por_corretor: true }, 3)).toBe(15);
    expect(diasParaConcluir(12, 5)).toBe(3);
    expect(diasParaConcluir(0, 5)).toBe(0);
    expect(diasParaConcluir(12, 0)).toBeNull();
  });
});
