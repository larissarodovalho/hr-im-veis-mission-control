/**
 * Lê um número digitado no padrão brasileiro ("1.718,30", "1718,3", "1.718").
 * Sem vírgula, pontos que separam grupos de três dígitos são milhar; qualquer outro ponto é decimal.
 * Devolve null para vazio ou texto inválido.
 */
export function parseNumeroBr(texto: string | number | null | undefined): number | null {
  const t = String(texto ?? "").replace(/\s/g, "");
  if (!t) return null;
  if (!/^[\d.,]+$/.test(t)) return null;
  let normalizado = t;
  if (t.includes(",")) normalizado = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) normalizado = t.replace(/\./g, "");
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

/** Número no padrão brasileiro: "1.718,30"; inteiros sem casas decimais. Vazio para null. */
export function formatarNumeroBr(valor: number | string | null | undefined): string {
  if (valor === null || valor === undefined || valor === "") return "";
  const n = Number(valor);
  if (!Number.isFinite(n)) return "";
  const casas = Number.isInteger(n) ? 0 : 2;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: 2 });
}
