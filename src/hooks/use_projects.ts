import { useCallback, useEffect, useSyncExternalStore } from "react";
import { projectService, type Project } from "@/service/api";
import { reloadFolders } from "./use_folders";

/**
 * Projectos do utilizador, partilhados por todos os ecrãs numa pequena store em memória
 * (o mesmo esquema das pastas): criar um projecto num sítio aparece logo nos outros.
 */
let projects: Project[] | null = null;
let loading = false;
let failed = false;
const listeners = new Set<() => void>();
let snapshot: { projects: Project[] | null; loading: boolean; failed: boolean } = { projects, loading, failed };
const update = () => {
  snapshot = { projects, loading, failed };
  listeners.forEach((listener) => listener());
};
const byName = (a: Project, b: Project) => a.name.localeCompare(b.name);

/** Sessão a que os projectos pertencem: outra conta no mesmo separador volta a carregar. */
let owner: string | null = null;

async function load(force = false) {
  const token = localStorage.getItem("auth_token");
  if (token !== owner) {
    owner = token;
    projects = null;
  }
  if (loading || (projects && !force)) return;
  loading = true;
  failed = false;
  update();
  try {
    projects = await projectService.list();
  } catch {
    failed = true;
    projects ??= [];
  } finally {
    loading = false;
    update();
  }
}

/** Volta a pedir os projectos (as contagens mudam quando se mexe em pastas ou códigos). */
export function reloadProjects() {
  return load(true);
}

function useProjects() {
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

  const create = useCallback(async (name: string) => {
    const project = await projectService.create(name.trim());
    projects = [...(projects ?? []), { ...project, folderCount: 0, qrCount: 0 }].sort(byName);
    update();
    return project;
  }, []);

  const rename = useCallback(async (id: string, name: string) => {
    const project = await projectService.rename(id, name.trim());
    projects = (projects ?? []).map((p) => (p.id === id ? { ...p, name: project.name } : p)).sort(byName);
    update();
    return project;
  }, []);

  /** Apaga o projecto; as pastas passam a pastas soltas (por isso as pastas também se recarregam). */
  const remove = useCallback(async (id: string) => {
    await projectService.remove(id);
    projects = (projects ?? []).filter((p) => p.id !== id);
    update();
    await reloadFolders();
  }, []);

  return { projects: state.projects, isLoading: state.loading, failed: state.failed, refetch: reloadProjects, create, rename, remove };
}

export { useProjects };
