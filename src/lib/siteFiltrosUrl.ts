/** Optional URL fields shared by public listing routes. */
export function validarFiltrosSite(search: Record<string, unknown>): {
  bairro?: string; faixa?: string; tipo?: string; empreendimento?: string;
} {
  const result: Record<string, string> = {};
  for (const key of ["bairro", "faixa", "tipo", "empreendimento"]) {
    const value = search[key];
    if (typeof value === "string" && value) result[key] = value;
  }
  return result;
}

/** Replace filters in one navigation, preserving unrelated URL fields. */
export function parametrosFiltrosSite(
  previous: URLSearchParams,
  changes: Partial<Record<"bairro" | "faixa" | "tipo" | "empreendimento", string>>,
) {
  const next = new URLSearchParams(previous);
  for (const [key, value] of Object.entries(changes)) {
    if (!value || value === "Todos" || value === "todos" || value === "todas") next.delete(key);
    else next.set(key, value);
  }
  return next;
}