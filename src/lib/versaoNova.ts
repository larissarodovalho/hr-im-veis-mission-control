// Depois de uma atualização, uma aba aberta ainda aponta para arquivos da versão anterior,
// que não existem mais. Recarregar a página busca a versão atual.
const CHAVE = "hr-recarga-versao-nova";
const INTERVALO_MS = 60_000;

export function ehErroDeVersaoAntiga(erro: unknown): boolean {
  const texto = erro instanceof Error ? erro.message : typeof erro === "string" ? erro : "";
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
    texto,
  );
}

/** Pode recarregar se a última recarga automática foi há mais de um minuto (evita laço). */
export function podeRecarregar(ultima: string | null, agora: number): boolean {
  const anterior = Number(ultima);
  return !ultima || !Number.isFinite(anterior) || agora - anterior > INTERVALO_MS;
}

/** Recarrega a página uma vez; devolve false quando já recarregou há pouco. */
export function recarregarParaVersaoNova(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const agora = Date.now();
    if (!podeRecarregar(window.sessionStorage.getItem(CHAVE), agora)) return false;
    window.sessionStorage.setItem(CHAVE, String(agora));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
