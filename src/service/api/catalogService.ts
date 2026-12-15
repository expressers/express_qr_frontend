import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";
import type { BillingCycle, Plan } from "./plansManagementService";

export type EditablePlanName = "FREE" | "PRO" | "PREMIUM" | "BUSINESS";

export interface CatalogPlan extends Plan {
  /** Tem alterações feitas no painel. */
  customized: boolean;
  defaults: {
    displayName: string;
    priceAoa: number;
    priceUsd: number;
    maxStatic: number;
    maxDynamic: number;
    analyticsWindowDays: number;
    maxMembers?: number;
  };
}

export interface CatalogPromotion {
  id: string;
  name: string;
  percentOff: number;
  plans: Array<"PRO" | "PREMIUM" | "BUSINESS">;
  cycles: BillingCycle[];
  startsAt: string;
  endsAt: string | null;
  active: boolean;
}

export interface Catalog {
  plans: CatalogPlan[];
  promotions: CatalogPromotion[];
}

export interface PlanChanges {
  displayName?: string;
  priceAoa?: number;
  priceUsd?: number;
  maxStatic?: number;
  maxDynamic?: number;
  analyticsWindowDays?: number;
  /** Só o plano Empresa (-1 = ilimitado). */
  maxMembers?: number;
  features?: {
    customColors?: boolean;
    customLogo?: boolean;
    heatmap?: boolean;
    projects?: boolean;
    forms?: boolean;
    prioritySupport?: boolean;
    analytics?: "basic" | "full";
  };
}

export interface PromotionDraft {
  name: string;
  percentOff: number;
  plans: Array<"PRO" | "PREMIUM" | "BUSINESS">;
  cycles: BillingCycle[];
  startsAt?: string | null;
  endsAt?: string | null;
  active?: boolean;
}

/** Gestão de preços, limites e promoções dos planos (só administradores). */
export const catalogService = {
  async get(): Promise<Catalog> {
    const response = await apiClient.get<ApiEnvelope<Catalog>>("/api/admin/catalog");
    return response.data.data;
  },

  async updatePlan(plan: EditablePlanName, changes: PlanChanges): Promise<Catalog> {
    const response = await apiClient.patch<ApiEnvelope<Catalog>>(`/api/admin/catalog/plans/${plan}`, { ...changes });
    return response.data.data;
  },

  async resetPlan(plan: EditablePlanName): Promise<Catalog> {
    const response = await apiClient.delete<ApiEnvelope<Catalog>>(`/api/admin/catalog/plans/${plan}`);
    return response.data.data;
  },

  async createPromotion(draft: PromotionDraft) {
    await apiClient.post("/api/admin/catalog/promotions", { ...draft });
  },

  async updatePromotion(id: string, changes: Partial<PromotionDraft>) {
    await apiClient.patch(`/api/admin/catalog/promotions/${encodeURIComponent(id)}`, { ...changes });
  },

  async deletePromotion(id: string) {
    await apiClient.delete(`/api/admin/catalog/promotions/${encodeURIComponent(id)}`);
  },
};
