import { useCallback, useEffect, useSyncExternalStore } from "react";
import { folderService, type Folder } from "@/service/api";

/**
 * Pastas do utilizador partilhadas por todos os ecrãs (gerador, edição, lista)
 * numa pequena store em memória: criar uma pasta num sítio aparece logo nos outros.
 */
let folders: Folder[] | null = null;
let loading = false;
let failed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
let snapshot: { folders: Folder[] | null; loading: boolean; failed: boolean } = { folders, loading, failed };
const update = () => {
  snapshot = { folders, loading, failed };
  emit();
};

/** Sessão a que as pastas pertencem: outra conta no mesmo separador volta a carregar. */
let owner: string | null = null;

async function load(force = false) {
  const token = localStorage.getItem("auth_token");
  if (token !== owner) {
    owner = token;
    folders = null;
  }
  if (loading || (folders && !force)) return;
  loading = true;
  failed = false;
  update();
  try {
    folders = await folderService.list();
  } catch {
    failed = true;
    folders ??= [];
  } finally {
    loading = false;
    update();
  }
}

/** Volta a pedir as pastas (ex.: depois de apagar um projecto, as pastas mudam de sítio). */
export function reloadFolders() {
  return load(true);
}

/** Limpa a store (logout). */
export function resetFolders() {
  folders = null;
  update();
}

function useFolders() {
  const state = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
  );

  useEffect(() => {
    void load();
  }, []);

  const refetch = useCallback(() => load(true), []);

  const create = useCallback(async (name: string, projectId: string | null = null) => {
    const folder = await folderService.create(name.trim(), projectId);
    folders = [...(folders ?? []), { ...folder, qrCount: folder.qrCount ?? 0 }].sort((a, b) => a.name.localeCompare(b.name));
    update();
    return folder;
  }, []);

  const rename = useCallback(async (id: string, name: string) => {
    const folder = await folderService.rename(id, name.trim());
    folders = (folders ?? []).map((f) => (f.id === id ? { ...f, name: folder.name } : f)).sort((a, b) => a.name.localeCompare(b.name));
    update();
    return folder;
  }, []);

  /** Põe a pasta noutro projecto (ou tira-a, com null). */
  const move = useCallback(async (id: string, projectId: string | null) => {
    const folder = await folderService.update(id, { projectId });
    folders = (folders ?? []).map((f) => (f.id === id ? { ...f, projectId: folder.projectId ?? null } : f));
    update();
    return folder;
  }, []);

  const remove = useCallback(async (id: string) => {
    await folderService.remove(id);
    folders = (folders ?? []).filter((f) => f.id !== id);
    update();
  }, []);

  return { folders: state.folders, isLoading: state.loading, failed: state.failed, refetch, create, rename, move, remove };
}

export { useFolders };
