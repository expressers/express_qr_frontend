import { Navigate, Outlet } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserAccount } from "@/hooks/userAccount";
import { useUserGetMe } from "@/hooks/use_userGetMe";
import { canManage, canManagePlans, type AccessInfo } from "@/utils/access";

interface StaffGateProps {
  user: AccessInfo;
  /** `false` enquanto ainda não sabemos o papel (primeira carga de /account/me). */
  settled: boolean;
  /** Quem entra; por omissão STAFF/ADMIN. */
  allow?: (user: AccessInfo) => boolean;
  /** Para onde vai quem não pode entrar. */
  fallback?: string;
}

/** Decisão pura do guarda: staff entra, desconhecido espera, o resto volta ao painel. */
function StaffGate({ user, settled, allow = canManage, fallback = "/dashboard" }: StaffGateProps) {
  if (allow(user)) return <Outlet />;

  const known = user.role != null || user.permissions != null;
  if (!known && !settled) {
    return (
      <div className="space-y-4 pt-4" role="status" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return <Navigate to={fallback} replace />;
}

/**
 * Só STAFF/ADMIN. A API volta a validar cada pedido: isto só evita mostrar
 * uma página vazia a quem não tem acesso.
 */
function StaffRoute() {
  const { state } = useUserAccount();
  const { isSettled } = useUserGetMe();

  return (
    <StaffGate
      settled={isSettled}
      user={{ role: state.user_role, permissions: state.user_permissions }}
    />
  );
}

/** Só ADMIN (planos e promoções). A equipa volta ao resumo de administração. */
function AdminRoute() {
  const { state } = useUserAccount();
  const { isSettled } = useUserGetMe();

  return (
    <StaffGate
      settled={isSettled}
      allow={canManagePlans}
      fallback="/dashboard/admin"
      user={{ role: state.user_role, permissions: state.user_permissions }}
    />
  );
}

export { StaffRoute, StaffGate, AdminRoute };
