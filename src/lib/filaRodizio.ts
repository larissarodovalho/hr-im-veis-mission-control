// Fila que libera, aos poucos, os clientes de uma lista importada para os corretores do rodízio.
// A liberação em si acontece no banco (fila_rodizio_liberar); aqui ficam a leitura da planilha e os rótulos.

export type ClienteFila = {
  nome: string;
  telefone: string | null;
  email: string | null;
  documento: string | null;
  endereco: string | null;
  observacoes: string | null;
};

export type ConfigFila = {
  ativa: boolean;
  quantidade_dia: number;
  por_corretor: boolean;
  dias_semana: number[];
  /** Pessoas que recebem as listas sem entrar no rodízio do WhatsApp. */
  participantes_extras: string[];
};

export type PessoaFila = {
  user_id: string;
  nome: string | null;
  ativo: boolean | null;
  participa_rodizio: boolean | null;
  chatwoot_agent_id: number | null;
  ordem_rodizio: number | null;
  corretor: boolean;
};

/**
 * Quem recebe os clientes das listas, na ordem da distribuição (espelha fila_rodizio_liberar):
 * a fila do WhatsApp e, depois dela, as pessoas ativas incluídas só para as listas.
 */
export function participantesDaFila(pessoas: PessoaFila[], extras: string[]): { user_id: string; extra: boolean }[] {
  const doWhatsapp = (p: PessoaFila) => !!p.participa_rodizio && p.chatwoot_agent_id != null && p.corretor;
  const porNome = (x: PessoaFila, y: PessoaFila) =>
    (x.nome ?? "").localeCompare(y.nome ?? "", "pt-BR") || x.user_id.localeCompare(y.user_id);
  const ativos = pessoas.filter((p) => p.ativo);
  const fila = ativos.filter(doWhatsapp)
    .sort((x, y) => (x.ordem_rodizio ?? Infinity) - (y.ordem_rodizio ?? Infinity) || porNome(x, y));
  const incluidos = ativos.filter((p) => !doWhatsapp(p) && extras.includes(p.user_id)).sort(porNome);
  return [...fila.map((p) => ({ user_id: p.user_id, extra: false })), ...incluidos.map((p) => ({ user_id: p.user_id, extra: true }))];
}

const CAMPOS = ["telefone", "email", "documento", "endereco", "observacoes"] as const;

/** Linhas da planilha → clientes, na ordem do arquivo; linha sem nome é ignorada. */
export function montarClientesFila(
  rows: Record<string, unknown>[],
  mapping: Record<string, string | undefined>,
): ClienteFila[] {
  const ler = (row: Record<string, unknown>, campo: string): string | null => {
    const coluna = mapping[campo];
    if (!coluna) return null;
    const valor = row[coluna];
    if (valor === undefined || valor === null) return null;
    const texto = String(valor).trim();
    return texto === "" ? null : texto;
  };
  const clientes: ClienteFila[] = [];
  for (const row of rows) {
    const nome = ler(row, "nome");
    if (!nome) continue;
    const cliente: ClienteFila = { nome, telefone: null, email: null, documento: null, endereco: null, observacoes: null };
    for (const campo of CAMPOS) cliente[campo] = ler(row, campo);
    clientes.push(cliente);
  }
  return clientes;
}

/** Dias da semana no padrão do banco: 1 = segunda ... 7 = domingo. */
export const OPCOES_DIAS: { id: string; label: string; dias: number[] }[] = [
  { id: "uteis", label: "Segunda a sexta", dias: [1, 2, 3, 4, 5] },
  { id: "sabado", label: "Segunda a sábado", dias: [1, 2, 3, 4, 5, 6] },
  { id: "todos", label: "Todos os dias", dias: [1, 2, 3, 4, 5, 6, 7] },
];

export function opcaoDias(dias: number[]): string {
  const chave = [...dias].sort((x, y) => x - y).join(",");
  return OPCOES_DIAS.find((o) => o.dias.join(",") === chave)?.id ?? "uteis";
}

/** Clientes liberados por dia: no total, ou a quantidade para cada corretor da fila. */
export function cotaDoDia(cfg: Pick<ConfigFila, "quantidade_dia" | "por_corretor">, corretoresNaFila: number): number {
  return cfg.quantidade_dia * (cfg.por_corretor ? corretoresNaFila : 1);
}

/** Dias de liberação necessários para esvaziar a fila; null quando nada é liberado. */
export function diasParaConcluir(aguardando: number, cota: number): number | null {
  if (aguardando <= 0) return 0;
  if (cota <= 0) return null;
  return Math.ceil(aguardando / cota);
}

/** Lista importada de onde a conta veio: o marcador da conta que é nome de uma lista da fila. */
export function listaDaConta(tags: readonly string[] | null | undefined, listas: readonly string[]): string | null {
  return (tags ?? []).find((t) => listas.includes(t)) ?? null;
}

/** Texto do selo da conta que veio de uma lista importada. */
export const rotuloBase = (lista: string) => `Base ${lista}`;
