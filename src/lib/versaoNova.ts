// Depois de uma atualização, uma aba aberta ainda aponta para arquivos da versão anterior,
// que não existem mais. Recarregar a página busca a versão atual.
const CHAVE = "hr-recarga-versao-nova";
const PREFIXO_JANELA = `${CHAVE}:`;
const INTERVALO_MS = 60_000;

let recargaEmAndamento = false;

function mensagemDoErro(erro: unknown): string {
  if (erro instanceof Error) return erro.message;
  if (typeof erro === "string") return erro;
  if (erro && typeof erro === "object" && "message" in erro) {
    const msg = (erro as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return "";
}

export function ehErroDeVersaoAntiga(erro: unknown): boolean {
  const texto = mensagemDoErro(erro);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk|ChunkLoadError/i.test(
    texto,
  );
}

/** Pode recarregar se a última recarga automática foi há mais de um minuto (evita laço). */
export function podeRecarregar(ultima: string | null, agora: number): boolean {
  const anterior = Number(ultima);
  return !ultima || !Number.isFinite(anterior) || agora - anterior > INTERVALO_MS;
}

function lerUltimaRecarga(): string | null {
  try {
    return window.sessionStorage.getItem(CHAVE);
  } catch {
    return window.name.startsWith(PREFIXO_JANELA) ? window.name.slice(PREFIXO_JANELA.length) : null;
  }
}

function salvarUltimaRecarga(agora: number): boolean {
  try {
    window.sessionStorage.setItem(CHAVE, String(agora));
    return true;
  } catch {
    if (!window.name || window.name.startsWith(PREFIXO_JANELA)) {
      window.name = `${PREFIXO_JANELA}${agora}`;
      return true;
    }
    return false;
  }
}

/** Recarrega a página uma vez; devolve false quando já recarregou há pouco. */
export function recarregarParaVersaoNova(): boolean {
  if (typeof window === "undefined") return false;
  if (recargaEmAndamento) return true;
  const agora = Date.now();
  if (!podeRecarregar(lerUltimaRecarga(), agora)) return false;
  if (!salvarUltimaRecarga(agora)) return false;
  recargaEmAndamento = true;
  window.location.reload();
  return true;
}

/** Apenas para testes unitários. */
export function resetarEstadoRecargaParaTeste(): void {
  recargaEmAndamento = false;
}
