import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";

export interface TransferRequest {
  id: string;
  reference: string;
  userId: string;
  email: string;
  name: string | null;
  plan: "PRO" | "PREMIUM";
  cycle: "monthly" | "annual";
  amount: number;
  currency: "AOA" | "USD";
  status: "PENDING" | "PAID" | "CANCELED" | string;
  createdAt: string;
  paidAt: string | null;
}

export interface BankTransferSettings {
  bankName: string;
  accountHolder: string;
  iban: string;
  proofEmail: string | null;
  whatsapp: string | null;
  extraNote: string | null;
}

/** Subscrições por transferência bancária (painel de gestão). */
export const subscriptionsAdminService = {
  async list(status: "PENDING" | "ALL") {
    const response = await apiClient.get<ApiEnvelope<{ requests: TransferRequest[] }>>("/api/admin/subscriptions", { status });
    return response.data.data.requests;
  },
  async approve(id: string) {
    await apiClient.post(`/api/admin/subscriptions/${encodeURIComponent(id)}/approve`);
  },
  async reject(id: string) {
    await apiClient.post(`/api/admin/subscriptions/${encodeURIComponent(id)}/reject`);
  },
  async getSettings() {
    const response = await apiClient.get<ApiEnvelope<{ settings: BankTransferSettings | null }>>("/api/admin/billing-settings");
    return response.data.data.settings;
  },
  async saveSettings(settings: BankTransferSettings) {
    const response = await apiClient.put<ApiEnvelope<{ settings: BankTransferSettings }>>("/api/admin/billing-settings", {
      ...settings,
    });
    return response.data.data.settings;
  },
};
