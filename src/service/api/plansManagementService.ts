import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";

export type PlanName = "FREE" | "PRO" | "PREMIUM" | "INTERNAL" | "BUSINESS";

export interface PlanFeatures {
  customColors?: boolean;
  analytics?: "basic" | "full";
  /** Mapa de calor das leituras (Pro e Premium). */
  heatmap?: boolean;
  /** Projectos que agrupam pastas (planos pagos). */
  projects?: boolean;
  /** Criador de formulários (Pro, Premium e Empresa). */
  forms?: boolean;
  [feature: string]: unknown;
}

export interface Plan {
  name: PlanName;
  /** "Free" | "Pro" | "Premium" (ou "Equipa ExpressQR" para INTERNAL). */
  displayName: string;
  /** -1 = ilimitado. */
  maxQrCodes: { STATIC: number; DYNAMIC: number };
  features: PlanFeatures;
  analyticsWindowDays: number;
  /** Pessoas na conta (1 = individual; -1 = ilimitado). Só o plano Empresa tem mais de 1. */
  maxMembers?: number;
  /** Preços de tabela: kwanzas na raiz (compatibilidade) e cada moeda em `prices`. */
  pricing?: {
    currency: "AOA";
    monthly: number;
    annual: number;
    annualSavingsPercent?: number;
    prices?: Record<PlanCurrency, PriceSet>;
  };
  /** Promoção em vigor, se houver. */
  promotion?: PlanPromotion | null;
  /** Preços finais (com a promoção aplicada). */
  finalPrices?: Record<PlanCurrency, PriceSet>;
}

export type BillingCycle = "monthly" | "annual";
export type PlanCurrency = "AOA" | "USD";

export interface PriceSet {
  monthly: number;
  annual: number;
}

export interface PlanPromotion {
  name: string;
  percentOff: number;
  /** Vazio = mensal e anual. */
  cycles: BillingCycle[];
  endsAt: string | null;
}

export interface PlansCatalog {
  plans: Plan[];
  suggestedCurrency: PlanCurrency;
  country: string | null;
  annualSavingsPercent: number;
  /** Pagamentos online (kursiPay) activos no servidor. */
  onlinePayments: boolean;
  /** Subscrição por transferência bancária (instruções por email). */
  transferPayments: boolean;
}

export type PaymentStatus = "PENDING" | "PROCESSING" | "PAID" | "FAILED" | "EXPIRED" | "CANCELED" | "REFUNDED";

export interface PlanPayment {
  id: string;
  plan: PlanName;
  cycle: BillingCycle;
  currency: PlanCurrency;
  amount: number;
  status: PaymentStatus;
  method: string | null;
  checkoutUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface PlanUsage {
  static: number;
  dynamic: number;
}

export interface Subscription {
  currentPeriodEnd: string | null;
  status: string;
}

export interface MyPlan {
  plan: Plan;
  usage: PlanUsage;
  /** -1 = ilimitado. */
  remaining: PlanUsage;
  subscription: Subscription | null;
}

export const plansManagementService = {
  async getPlans() {
    return (await this.getCatalog()).plans;
  },

  async getCatalog(): Promise<PlansCatalog> {
    const response = await apiClient.get<ApiEnvelope<Partial<PlansCatalog> & { plans: Plan[] }>>("/api/plans");
    const data = response.data.data;
    return {
      plans: data.plans,
      suggestedCurrency: data.suggestedCurrency === "USD" ? "USD" : "AOA",
      country: data.country ?? null,
      annualSavingsPercent: data.annualSavingsPercent ?? 0,
      onlinePayments: Boolean(data.onlinePayments),
      transferPayments: Boolean(data.transferPayments),
    };
  },

  /** Cria o pagamento no servidor (o valor é sempre calculado lá) e devolve o link do checkout. */
  async startCheckout(input: { plan: "PRO" | "PREMIUM" | "BUSINESS"; cycle: BillingCycle; currency: PlanCurrency }) {
    const response = await apiClient.post<
      ApiEnvelope<{ mode: "online" | "transfer"; paymentId: string; checkoutUrl?: string }>
    >(
      "/api/billing/checkout",
      input,
    );
    return response.data.data;
  },

  async getPayment(id: string) {
    const response = await apiClient.get<ApiEnvelope<{ payment: PlanPayment }>>(
      `/api/billing/payments/${encodeURIComponent(id)}`,
    );
    return response.data.data.payment;
  },

  async listPayments() {
    const response = await apiClient.get<ApiEnvelope<{ payments: PlanPayment[] }>>("/api/billing/payments");
    return response.data.data.payments;
  },

  async getMyPlan() {
    const response =
      await apiClient.get<ApiEnvelope<MyPlan>>("/api/plans/my-plan");
    return response.data.data;
  },
};
