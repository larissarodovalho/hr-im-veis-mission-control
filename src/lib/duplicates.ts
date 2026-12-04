import { supabase } from "@/integrations/supabase/client";

export const onlyDigits = (s?: string | null) => (s || "").replace(/\D/g, "");
export const normEmail = (s?: string | null) => (s || "").trim().toLowerCase();
// Nome normalizado para comparar duplicidades: sem acento, minúsculo, espaços simples.
export const normName = (s?: string | null) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export type DuplicateMatch = {
  table: "leads" | "contas";
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  documento?: string | null | undefined;
  etapa?: string | null | undefined;
  categoria?: string | null | undefined;
  responsavel_nome?: string | null | undefined;
  matchedBy: ("email" | "telefone" | "documento" | "nome")[];
};

/** Match forte (telefone/e-mail/documento) bloqueia o cadastro; só nome apenas avisa. */
export const isStrongMatch = (m: DuplicateMatch) => m.matchedBy.some((b) => b !== "nome");


/**
 * Procura duplicidades em leads e contas por telefone (normalizado) e e-mail.
 * Usa a função SECURITY DEFINER `check_duplicate_contact` para que corretores
 * também sejam avisados quando o cadastro pertence a outro corretor — a função
 * devolve apenas dados mínimos (nome, etapa, responsável), sem expor telefone
 * ou e-mail dos registros que o corretor não pode ver.
 */
export async function findDuplicates(input: {
  email?: string | null | undefined;
  telefone?: string | null | undefined;
  documento?: string | null | undefined;
  nome?: string | null | undefined;
}): Promise<DuplicateMatch[]> {
  const email = normEmail(input.email);
  const telDigits = onlyDigits(input.telefone);
  const docDigits = onlyDigits(input.documento);
  const nome = normName(input.nome);


  const matches = new Map<string, DuplicateMatch>();
  const addOrMerge = (
    key: string,
    base: Omit<DuplicateMatch, "matchedBy">,
    by: DuplicateMatch["matchedBy"][number],
  ) => {
    const existing = matches.get(key);
    if (existing) {
      if (!existing.matchedBy.includes(by)) existing.matchedBy.push(by);
    } else {
      matches.set(key, { ...base, matchedBy: [by] });
    }
  };

  if (email || telDigits) {
    const { data, error } = await supabase.rpc("check_duplicate_contact", {
      _phone: telDigits || "",
      _email: email || "",
    });
    if (!error && data) {
      for (const row of data as any[]) {
        const table: "leads" | "contas" = row.entidade === "lead" ? "leads" : "contas";
        const key = `${table}:${row.id}`;
        const primary: "telefone" | "email" = telDigits ? "telefone" : "email";
        addOrMerge(
          key,
          {
            table,
            id: row.id,
            nome: row.nome,
            email: null,
            telefone: null,
            etapa: row.etapa,
            responsavel_nome: row.responsavel_nome,
          },
          primary,
        );
        if (telDigits && email) addOrMerge(key, matches.get(key)!, "email");
      }
    }
  }

  // Documento — consulta direta (RLS filtra normalmente)
  if (docDigits) {
    const { data } = await supabase
      .from("contas")
      .select("id,nome,email,telefone,documento")
      .ilike("documento", `%${docDigits}%`)
      .limit(10);
    (data ?? []).forEach((r) => {
      if (onlyDigits(r.documento).includes(docDigits)) {
        const key = `contas:${r.id}`;
        addOrMerge(
          key,
          {
            table: "contas",
            id: r.id,
            nome: r.nome,
            email: r.email ?? null,
            telefone: r.telefone ?? null,
            documento: r.documento ?? null,
          },
          "documento",
        );
      }
    });
  }

  // Nome — apenas aviso (não bloqueia). Função SECURITY DEFINER para corretores também verem.
  if (nome.length >= 4) {
    const { data } = await supabase.rpc("check_duplicate_conta_name", { _name: nome });
    for (const row of (data ?? []) as any[]) {
      const table: "leads" | "contas" = row.entidade === "lead" ? "leads" : "contas";
      addOrMerge(
        `${table}:${row.id}`,
        {
          table,
          id: row.id,
          nome: row.nome,
          email: null,
          telefone: null,
          etapa: row.etapa,
          responsavel_nome: row.responsavel_nome,
        },
        "nome",
      );
    }
  }

  // Enriquecimento: em qual funil a conta está (Carteira / Marketing)
  const contaIds = Array.from(matches.values()).filter((m) => m.table === "contas").map((m) => m.id);
  if (contaIds.length) {
    const { data } = await supabase.from("contas").select("id,categoria").in("id", contaIds);
    (data ?? []).forEach((c: any) => {
      const m = matches.get(`contas:${c.id}`);
      if (m) m.categoria = c.categoria ?? null;
    });
  }

  return Array.from(matches.values());
}


export function describeMatch(m: DuplicateMatch): string {
  const where = m.table === "leads" ? "Lead" : "Conta";
  const by = m.matchedBy
    .map((b) => (b === "email" ? "e-mail" : b === "telefone" ? "telefone" : b === "documento" ? "documento" : "nome"))
    .join(" e ");
  const resp = m.responsavel_nome ? ` — responsável: ${m.responsavel_nome}` : "";
  return `${where} já cadastrado(a) (${by}): ${m.nome}${resp}`;
}
