import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";

export const FORM_FIELD_TYPES = [
  "SHORT_TEXT",
  "PARAGRAPH",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DATE",
  "SINGLE_CHOICE",
  "MULTIPLE_CHOICE",
  "DROPDOWN",
  "RATING",
] as const;
export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export const CHOICE_TYPES: readonly FormFieldType[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  required: boolean;
  options?: string[];
  /** Avaliação: número de estrelas. */
  max?: number;
}

export interface FormSettings {
  confirmationMessage?: string;
  redirectUrl?: string | null;
  notifyOwner?: boolean;
}

export interface FormQr {
  id: string;
  type: "STATIC" | "DYNAMIC";
  slug: string | null;
  imageUrl: string | null;
}

export interface FormItem {
  id: string;
  title: string;
  description: string | null;
  fields: FormField[];
  settings: FormSettings;
  slug: string;
  url: string;
  isAccepting: boolean;
  folderId: string | null;
  createdById: string | null;
  ownerId: string;
  qrCode: FormQr | null;
  responseCount: number;
  createdAt: string;
  updatedAt: string;
}

export type FormAnswer = string | string[] | number;

export interface FormResponseItem {
  id: string;
  answers: Record<string, FormAnswer>;
  createdAt: string;
}

export type FieldSummary =
  | { fieldId: string; answered: number; kind: "choice"; counts: Record<string, number> }
  | { fieldId: string; answered: number; kind: "number"; average: number | null; distribution: Record<string, number> }
  | { fieldId: string; answered: number; kind: "text"; latest: string[] };

export interface PublicForm {
  title: string;
  description: string | null;
  fields: FormField[];
  isAccepting: boolean;
  confirmationMessage: string | null;
  redirectUrl: string | null;
}

export type FormChanges = Partial<Pick<FormItem, "title" | "description" | "fields" | "settings" | "isAccepting" | "folderId">>;

/** Formulários (Pro, Premium e Empresa). */
export const formService = {
  async list(filters: { folderId?: string; projectId?: string } = {}) {
    const response = await apiClient.get<ApiEnvelope<{ forms: FormItem[] }>>("/api/forms", filters);
    return response.data.data.forms;
  },
  async get(id: string) {
    return (await apiClient.get<ApiEnvelope<{ form: FormItem }>>(`/api/forms/${encodeURIComponent(id)}`)).data.data.form;
  },
  async create(input: { title: string; folderId?: string | null }) {
    return (await apiClient.post<ApiEnvelope<{ form: FormItem }>>("/api/forms", input)).data.data.form;
  },
  async update(id: string, changes: FormChanges) {
    return (await apiClient.patch<ApiEnvelope<{ form: FormItem }>>(`/api/forms/${encodeURIComponent(id)}`, changes as Record<string, unknown>)).data.data.form;
  },
  async remove(id: string) {
    await apiClient.delete(`/api/forms/${encodeURIComponent(id)}`);
  },
  async createQr(id: string) {
    return (await apiClient.post<ApiEnvelope<{ form: FormItem }>>(`/api/forms/${encodeURIComponent(id)}/qrcode`)).data.data.form;
  },
  async responses(id: string, take = 50, skip = 0) {
    return (
      await apiClient.get<ApiEnvelope<{ responses: FormResponseItem[]; total: number }>>(`/api/forms/${encodeURIComponent(id)}/responses`, { take, skip })
    ).data.data;
  },
  async summary(id: string) {
    return (await apiClient.get<ApiEnvelope<{ total: number; summary: FieldSummary[] }>>(`/api/forms/${encodeURIComponent(id)}/summary`)).data.data;
  },
  async deleteResponse(id: string, responseId: string) {
    await apiClient.delete(`/api/forms/${encodeURIComponent(id)}/responses/${encodeURIComponent(responseId)}`);
  },
  export(id: string, format: "xlsx" | "csv") {
    return apiClient.getBlob(`/api/forms/${encodeURIComponent(id)}/export`, { format });
  },
  // Público (quem responde, sem conta).
  async publicGet(slug: string) {
    return (await apiClient.get<ApiEnvelope<{ form: PublicForm }>>(`/api/public/forms/${encodeURIComponent(slug)}`)).data.data.form;
  },
  async publicSubmit(slug: string, answers: Record<string, FormAnswer>, website = "") {
    await apiClient.post(`/api/public/forms/${encodeURIComponent(slug)}/responses`, { answers, website });
  },
};

/** Identificador novo para uma pergunta (curto, sem caracteres especiais). */
export function newFieldId() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-"[b % 64]).join("");
}
