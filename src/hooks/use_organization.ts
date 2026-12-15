import { useCallback, useEffect, useSyncExternalStore } from "react";
import { authService, organizationService, type OrganizationOverview } from "@/service/api";

/**
 * Empresa da sessão, partilhada por todos os componentes (menu, lista, página Empresa).
 * Um só pedido por sessão; `refresh()` volta a pedir depois de uma alteração.
 */
let state: { data: OrganizationOverview | null; loading: boolean; key: string | null } = { data: null, loading: false, key: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function load(key: string) {
  state = { ...state, loading: true, key };
  emit();
  try {
    const data = await organizationService.get();
    if (state.key === key) state = { data, loading: false, key };
  } catch {
    if (state.key === key) state = { data: { organization: null }, loading: false, key };
  }
  emit();
}

function useOrganization() {
  const snapshot = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );

  const token = typeof localStorage !== "undefined" ? localStorage.getItem("auth_token") : null;
  useEffect(() => {
    if (!token || !authService.isAuthenticated()) return;
    if (state.key !== token) void load(token);
  }, [token]);

  const refresh = useCallback(() => {
    if (token) void load(token);
  }, [token]);

  const org = snapshot.data?.organization ?? null;
  return {
    data: snapshot.data,
    organization: org,
    role: snapshot.data?.role ?? null,
    isCompany: Boolean(org),
    isLoading: snapshot.loading && !snapshot.data,
    refresh,
  };
}

export { useOrganization };
