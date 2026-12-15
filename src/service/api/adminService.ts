import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";

export type ManagedPlan = "FREE" | "PRO" | "PREMIUM" | "BUSINESS";
export type ManagedStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type PlanPeriodDays = 30 | 90 | 365;

export interface AdminPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  /** Plano efectivo (FREE/PRO/PREMIUM/INTERNAL) ou `null` se o servidor não o enviar. */
  plan: string | null;
  /** Fim da subscrição em ISO, ou `null`. */
  planEndsAt: string | null;
  /** Plano actual é um teste grátis. */
  isTrial: boolean;
  avatarUrl: string | null;
  createdAt: string | null;
  lastLoginAt: string | null;
  counts: { static: number; dynamic: number; scans30d: number };
}

export interface AdminOverview {
  users: { total: number; newLast7Days: number; newLast30Days: number; byStatus: Record<string, number> };
  plans: {
    effective: Record<string, number>;
    /** Subscrições pagas (sem testes grátis). */
    paying?: { PRO: number; PREMIUM: number; BUSINESS?: number };
    /** Testes grátis activos. */
    trials?: { PRO: number; PREMIUM: number; BUSINESS?: number };
  };
  qrCodes: { total: number; byType: Record<string, number> };
  scans: { total: number; last7Days: number };
  revenue: { currency: string; monthlyEstimate: number };
}

export interface AdminUsersQuery {
  search?: string;
  role?: string;
  status?: string;
  plan?: string;
  page?: number;
  limit?: number;
}

export interface AdminUsersPage {
  users: AdminUser[];
  pagination: AdminPagination;
}

export interface AdminAuditLog {
  id: string;
  createdAt: string;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
}

export interface AdminAuditPage {
  logs: AdminAuditLog[];
  pagination: AdminPagination;
}

type Raw = Record<string, unknown>;

const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === "object" ? (value as Raw) : null;
}

/**
 * O plano e o fim da subscrição podem vir no próprio utilizador ou aninhados
 * (`subscription`, `plan`); lê os formatos conhecidos e ignora o resto.
 */
function readPlan(raw: Raw): { plan: string | null; endsAt: string | null } {
  const subscription = asRecord(raw.subscription) ?? asRecord(raw.activeSubscription);
  const planObject = asRecord(raw.plan);
  const plan =
    asString(raw.plan) ??
    asString(raw.effectivePlan) ??
    asString(planObject?.effectivePlan) ??
    asString(planObject?.name) ??
    asString(subscription?.plan) ??
    asString(subscription?.planName);
  const endsAt =
    asString(raw.planEndsAt) ??
    asString(raw.currentPeriodEnd) ??
    asString(raw.subscriptionEndsAt) ??
    asString(subscription?.currentPeriodEnd);
  return { plan, endsAt };
}

function toAdminUser(raw: Raw): AdminUser {
  const { plan, endsAt } = readPlan(raw);
  const fullName = [asString(raw.firstName), asString(raw.lastName)].filter(Boolean).join(" ");
  return {
    id: String(raw.id ?? ""),
    email: asString(raw.email) ?? "",
    name: asString(raw.displayName) ?? fullName,
    role: asString(raw.role) ?? "USER",
    status: asString(raw.status) ?? "ACTIVE",
    plan,
    planEndsAt: endsAt,
    isTrial: asRecord(raw.subscription)?.isTrial === true,
    avatarUrl: asString(raw.avatarUrl),
    createdAt: asString(raw.createdAt),
    lastLoginAt: asString(raw.lastLoginAt),
    counts: {
      static: Number(asRecord(raw.counts)?.static ?? 0),
      dynamic: Number(asRecord(raw.counts)?.dynamic ?? 0),
      scans30d: Number(asRecord(raw.counts)?.scans30d ?? 0),
    },
  };
}

function toPagination(raw: unknown, fallbackLimit: number, count: number): AdminPagination {
  const p = asRecord(raw) ?? {};
  const limit = Number(p.limit) || fallbackLimit;
  const total = Number(p.total ?? count);
  return {
    page: Number(p.page) || 1,
    limit,
    total,
    totalPages: Number(p.totalPages) || Math.max(1, Math.ceil(total / limit)),
  };
}

function toAuditLog(raw: Raw): AdminAuditLog {
  return {
    id: String(raw.id ?? ""),
    createdAt: String(raw.createdAt ?? ""),
    actorEmail: asString(raw.actorEmail),
    actorRole: asString(raw.actorRole),
    action: asString(raw.action) ?? "",
    targetType: asString(raw.targetType),
    targetId: asString(raw.targetId),
  };
}

export const adminService = {
  async listUsers(query: AdminUsersQuery = {}): Promise<AdminUsersPage> {
    const limit = query.limit ?? 20;
    const response = await apiClient.get<ApiEnvelope<{ users?: Raw[]; pagination?: unknown }>>(
      "/api/admin/users",
      { ...query, limit },
    );
    const users = (response.data.data.users ?? []).map(toAdminUser);
    return { users, pagination: toPagination(response.data.data.pagination, limit, users.length) };
  },

  async overview(): Promise<AdminOverview> {
    const response = await apiClient.get<ApiEnvelope<AdminOverview>>("/api/admin/stats");
    return response.data.data;
  },

  /** Elimina a conta e todos os QR codes (o utilizador recebe um email de confirmação). */
  async changeRole(userId: string, role: "USER" | "STAFF" | "ADMIN") {
    await apiClient.patch(`/api/admin/users/${encodeURIComponent(userId)}/role`, { role });
  },

  async deleteUser(userId: string) {
    await apiClient.delete(`/api/admin/users/${encodeURIComponent(userId)}`);
  },

  async changePlan(userId: string, data: { plan: ManagedPlan; periodDays?: PlanPeriodDays; trial?: boolean }) {
    const response = await apiClient.patch<ApiEnvelope<{ plan: string; currentPeriodEnd?: string | null }>>(
      `/api/admin/users/${encodeURIComponent(userId)}/plan`,
      { ...data },
    );
    return response.data.data;
  },

  async changeStatus(userId: string, status: ManagedStatus) {
    const response = await apiClient.patch<ApiEnvelope<{ userId: string; newStatus: string }>>(
      `/api/admin/users/${encodeURIComponent(userId)}/status`,
      { status },
    );
    return response.data.data;
  },

  async listAuditLogs(query: { page?: number; limit?: number } = {}): Promise<AdminAuditPage> {
    const limit = query.limit ?? 20;
    const response = await apiClient.get<ApiEnvelope<{ logs?: Raw[]; pagination?: unknown }>>(
      "/api/admin/audit-logs",
      { ...query, limit },
    );
    const logs = (response.data.data.logs ?? []).map(toAuditLog);
    return { logs, pagination: toPagination(response.data.data.pagination, limit, logs.length) };
  },
};
