import apiClient from "./apiClient";
import type { ApiEnvelope } from "./qrCodeService";

export type OrgRole = "OWNER" | "ADMIN" | "MEMBER";

export interface OrgMember {
  id: string;
  userId: string;
  role: OrgRole;
  email: string;
  name: string;
  joinedAt: string;
  lastLoginAt: string | null;
}

export interface OrgInvite {
  id: string;
  email: string;
  role: OrgRole;
  expiresAt: string;
  createdAt: string;
}

export interface OrganizationOverview {
  organization: { id: string; name: string; ownerId: string } | null;
  role?: OrgRole;
  /** Lugares do plano: `max` -1 = ilimitado; `used` = membros + convites pendentes. */
  seats?: { max: number; used: number; members: number; pending: number };
  plan?: string;
  members?: OrgMember[];
  invites?: OrgInvite[];
}

export interface InvitePreview {
  organizationName: string;
  email: string;
  role: OrgRole;
  expiresAt: string;
}

/** Conta empresa: empresa, membros, papéis e convites. */
export const organizationService = {
  async get() {
    return (await apiClient.get<ApiEnvelope<OrganizationOverview>>("/api/organization")).data.data;
  },
  async create(name: string) {
    return (await apiClient.post<ApiEnvelope<{ organization: { id: string; name: string } }>>("/api/organization", { name })).data.data;
  },
  async rename(name: string) {
    return (await apiClient.patch<ApiEnvelope<{ organization: { id: string; name: string } }>>("/api/organization", { name })).data.data;
  },
  async invite(email: string, role: "ADMIN" | "MEMBER") {
    return (await apiClient.post<ApiEnvelope<{ invite: OrgInvite }>>("/api/organization/invites", { email, role })).data.data;
  },
  async cancelInvite(id: string) {
    await apiClient.delete(`/api/organization/invites/${encodeURIComponent(id)}`);
  },
  async changeRole(memberId: string, role: "ADMIN" | "MEMBER") {
    await apiClient.patch(`/api/organization/members/${encodeURIComponent(memberId)}`, { role });
  },
  async removeMember(memberId: string) {
    await apiClient.delete(`/api/organization/members/${encodeURIComponent(memberId)}`);
  },
  async leave() {
    await apiClient.post("/api/organization/leave", {});
  },
  async previewInvite(token: string) {
    return (await apiClient.get<ApiEnvelope<{ invite: InvitePreview }>>(`/api/organization/invites/${encodeURIComponent(token)}`)).data.data.invite;
  },
  async acceptInvite(token: string) {
    return (await apiClient.post<ApiEnvelope<{ organizationName: string; role: OrgRole }>>(`/api/organization/invites/${encodeURIComponent(token)}/accept`, {})).data.data;
  },
};

/** Convite à espera de sessão (o visitante entrou ou criou conta a meio). */
export const PENDING_INVITE_KEY = "expressqr.pendingInvite";
