import apiClient, { type BlobDownload } from "./apiClient";
import type { QrDesign as FullQrDesign } from "@/lib/qr/QrDesign";
import type { QrContentType } from "@/lib/qr/qrContent";

export type QrType = "STATIC" | "DYNAMIC";
export type QrFormat = "png" | "svg" | "pdf";

export interface ApiEnvelope<T> {
  success: true;
  data: T;
}

/** Design do QR (cores, formas, logótipo, moldura); ver lib/qr/QrDesign.ts. */
export type QrDesign = FullQrDesign;
export type { QrContentType };

export interface QrCode {
  id: string;
  type: QrType;
  title: string | null;
  description: string | null;
  tags: string[] | null;
  slug: string | null;
  targetUrl: string | null;
  staticContent: string | null;
  isActive: boolean;
  imageUrl: string | null;
  /** Design guardado; `null` = preto sobre branco. */
  design?: QrDesign | null;
  contentType?: QrContentType;
  /** Campos do conteúdo (para editar); null nos QR antigos. */
  contentData?: Record<string, unknown> | null;
  folderId?: string | null;
  scanCount: number;
  /** Dono (numa empresa, o dono da empresa) e quem o criou. */
  ownerId?: string;
  createdById?: string | null;
  /** Acima do limite do plano actual: guardado, mas bloqueado (sem imagem). */
  locked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QrCodeList {
  qrcodes: QrCode[];
  total: number;
  take: number;
  skip: number;
}

export interface CreateQrCodeInput {
  type: QrType;
  contentType?: QrContentType;
  content?: unknown;
  targetUrl?: string;
  staticContent?: string;
  title?: string;
  description?: string;
  tags?: string[];
  design?: QrDesign;
  folderId?: string | null;
}

export interface UpdateQrCodeInput {
  title?: string;
  description?: string;
  tags?: string[];
  contentType?: QrContentType;
  content?: unknown;
  targetUrl?: string;
  staticContent?: string;
  isActive?: boolean;
  design?: QrDesign | null;
  folderId?: string | null;
}

/** Filtros da lista (aplicados no servidor, à lista e ao total). */
export interface QrListFilters {
  isActive?: boolean;
  search?: string;
  type?: QrType;
  contentType?: QrContentType[];
  /** Id da pasta, ou `none` para os QR fora de pastas. */
  folderId?: string;
  /** QR em qualquer pasta deste projecto. */
  projectId?: string;
  tag?: string;
}

export interface Folder {
  id: string;
  name: string;
  qrCount: number;
  /** Projecto da pasta; null = pasta solta. */
  projectId?: string | null;
}

export interface Project {
  id: string;
  name: string;
  folderCount: number;
  qrCount: number;
}

/** Pedido ao gerador anónimo: texto livre ou conteúdo estruturado, com formas/moldura. */
export interface PublicQrInput {
  content: unknown;
  contentType?: QrContentType;
  design?: QrDesign;
}

export interface PublicStaticQr {
  svg: string;
  dataUrl: string;
  format: "svg";
}

export const qrCodeService = {
  /** Filtros aplicados no servidor (omitidos = todos). */
  async list({ contentType, ...params }: { skip?: number; take?: number } & QrListFilters = {}) {
    const response = await apiClient.get<ApiEnvelope<QrCodeList>>("/api/qrcodes", {
      ...params,
      ...(contentType?.length ? { contentType: contentType.join(",") } : {}),
    });
    return response.data.data;
  },

  /** Tags usadas nos QR do utilizador. */
  async tags() {
    const response = await apiClient.get<ApiEnvelope<{ tags: string[] }>>("/api/qrcodes/tags");
    return response.data.data.tags;
  },

  /** Normaliza um logótipo no servidor (PNG ≤ 256 px). Exige plano com logótipo. */
  async normalizeLogo(dataUrl: string) {
    const response = await apiClient.post<ApiEnvelope<{ logo: string }>>("/api/qrcodes/logo", { dataUrl });
    return response.data.data.logo;
  },

  async getById(id: string) {
    const response = await apiClient.get<ApiEnvelope<{ qrcode: QrCode }>>(
      `/api/qrcodes/${encodeURIComponent(id)}`,
    );
    return response.data.data.qrcode;
  },

  async create(data: CreateQrCodeInput) {
    const response = await apiClient.post<ApiEnvelope<QrCode>>(
      "/api/qrcodes",
      { ...data },
    );
    return response.data.data;
  },

  async update(id: string, data: UpdateQrCodeInput) {
    const response = await apiClient.patch<ApiEnvelope<QrCode>>(
      `/api/qrcodes/${encodeURIComponent(id)}`,
      { ...data },
    );
    return response.data.data;
  },

  async remove(id: string) {
    const response = await apiClient.delete<ApiEnvelope<{ id: string }>>(
      `/api/qrcodes/${encodeURIComponent(id)}`,
    );
    return response.data.data;
  },

  /** Geração anónima sem persistência: devolve o SVG inline e um data URL. */
  async generatePublicStatic(input: string | PublicQrInput) {
    const body = typeof input === "string" ? { content: input } : { ...input };
    const response = await apiClient.post<ApiEnvelope<PublicStaticQr>>("/api/qrcodes/public/static", body);
    return response.data.data;
  },

  /** Download anónimo: o servidor gera o ficheiro a partir do conteúdo. */
  async downloadPublic(data: (PublicQrInput | { content: string }) & { format: QrFormat }): Promise<BlobDownload> {
    return apiClient.postBlob("/api/qrcodes/public/download", { ...data });
  },

  /** Download autenticado de um QR do próprio utilizador. */
  async download(id: string, format: QrFormat): Promise<BlobDownload> {
    return apiClient.getBlob(
      `/api/qrcodes/${encodeURIComponent(id)}/download`,
      { format },
    );
  },
};

export const folderService = {
  async list() {
    const response = await apiClient.get<ApiEnvelope<{ folders: Folder[] }>>("/api/folders");
    return response.data.data.folders;
  },

  async create(name: string, projectId: string | null = null) {
    const response = await apiClient.post<ApiEnvelope<{ folder: Folder }>>("/api/folders", projectId ? { name, projectId } : { name });
    return response.data.data.folder;
  },

  async rename(id: string, name: string) {
    return folderService.update(id, { name });
  },

  /** Muda o nome e/ou o projecto (null tira a pasta do projecto). */
  async update(id: string, changes: { name?: string; projectId?: string | null }) {
    const response = await apiClient.patch<ApiEnvelope<{ folder: Folder }>>(`/api/folders/${encodeURIComponent(id)}`, changes);
    return response.data.data.folder;
  },

  async remove(id: string) {
    await apiClient.delete(`/api/folders/${encodeURIComponent(id)}`);
  },
};

/** Projectos (planos pagos): agrupam pastas. */
export const projectService = {
  async list() {
    const response = await apiClient.get<ApiEnvelope<{ projects: Project[] }>>("/api/projects");
    return response.data.data.projects;
  },

  async create(name: string) {
    const response = await apiClient.post<ApiEnvelope<{ project: Project }>>("/api/projects", { name });
    return response.data.data.project;
  },

  async rename(id: string, name: string) {
    const response = await apiClient.patch<ApiEnvelope<{ project: Project }>>(`/api/projects/${encodeURIComponent(id)}`, { name });
    return response.data.data.project;
  },

  /** Apaga o projecto; as pastas passam a pastas soltas e os códigos QR ficam onde estão. */
  async remove(id: string) {
    await apiClient.delete(`/api/projects/${encodeURIComponent(id)}`);
  },
};
