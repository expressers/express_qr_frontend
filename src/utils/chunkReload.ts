/**
 * Depois de um deploy, um separador aberto ainda pede os ficheiros JavaScript da versão
 * anterior, que já não existem: a página falhava ("Não foi possível carregar") até ao refresh.
 * Aqui o refresh é automático, uma única vez por minuto (evita ciclos se o erro for outro).
 */
const KEY = "expressqr.chunkReloadAt";

export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk|error loading dynamically|Unable to preload CSS|MIME type/i.test(
    message,
  );
}

/** Instala o refresh automático para erros de pré-carregamento do Vite. */
export function installChunkReload(): void {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewVersion()) event.preventDefault();
  });
}
