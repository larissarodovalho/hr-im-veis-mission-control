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
};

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
