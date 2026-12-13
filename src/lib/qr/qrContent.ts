import { z } from "zod";
import { isHttpUrl } from "@/utils/safeUrl";

/**
 * Tipos de conteúdo do QR: validação e codificação no texto do QR.
 *
 * Espelha `express_qr_backend/src/core/domain/services/QrContent.ts` (mesmas regras e a
 * mesma codificação, para a pré-visualização ser a imagem final). As mensagens aqui são
 * CHAVES de tradução (`translations.components.QrContent.errors`), não texto.
 */
export const QR_CONTENT_TYPES = [
  "URL",
  "WHATSAPP",
  "WIFI",
  "VCARD",
  "TEXT",
  "EMAIL",
  "PHONE",
  "SMS",
  "LOCATION",
  "EVENT",
] as const;

export type QrContentType = (typeof QR_CONTENT_TYPES)[number];

/** Tipos cujo conteúdo é um URL http(s): só estes podem ser dinâmicos. */
export const DYNAMIC_CONTENT_TYPES: readonly QrContentType[] = ["URL", "WHATSAPP", "LOCATION"];

export const isDynamicCapable = (type: QrContentType) => DYNAMIC_CONTENT_TYPES.includes(type);

export type ContentErrorKey =
  | "required"
  | "tooLong"
  | "invalidPhone"
  | "invalidEmail"
  | "invalidUrl"
  | "invalidDate"
  | "invalidNumber"
  | "passwordRequired"
  | "endBeforeStart";

const text = (max: number) => z.string().trim().max(max, "tooLong");
const required = (max: number) => text(max).min(1, "required");
const optional = (max: number) => text(max).optional().transform((v) => (v ? v : undefined));
const phone = z.string().trim().min(1, "required").regex(/^\+?[0-9 ()-]{6,24}$/, "invalidPhone");
const optionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.string().regex(/^\+?[0-9 ()-]{6,24}$/, "invalidPhone").optional());
const email = z.string().trim().min(1, "required").max(254, "tooLong").email("invalidEmail");
const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.string().email("invalidEmail").optional());
const httpUrl = z.string().trim().min(1, "required").max(2048, "tooLong").refine(isHttpUrl, "invalidUrl");
const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.string().refine(isHttpUrl, "invalidUrl").optional());
const dateTime = z.string().trim().min(1, "required").refine((v) => !Number.isNaN(Date.parse(v)), "invalidDate");
const coordinate = (min: number, max: number) =>
  z.coerce.number({ message: "invalidNumber" }).min(min, "invalidNumber").max(max, "invalidNumber");

export const contentSchemas = {
  URL: z.object({ url: httpUrl }),
  TEXT: z.object({ text: required(2000) }),
  EMAIL: z.object({ to: email, subject: optional(200), body: optional(1000) }),
  PHONE: z.object({ phone }),
  SMS: z.object({ phone, message: optional(500) }),
  WHATSAPP: z.object({ phone, message: optional(500) }),
  WIFI: z
    .object({
      ssid: required(64),
      encryption: z.enum(["WPA", "WEP", "nopass"]).default("WPA"),
      password: optional(63),
      hidden: z.boolean().optional().default(false),
    })
    .refine((v) => v.encryption === "nopass" || !!v.password, { message: "passwordRequired", path: ["password"] }),
  VCARD: z.object({
    firstName: required(80),
    lastName: optional(80),
    organization: optional(120),
    jobTitle: optional(120),
    phone: optionalPhone,
    mobile: optionalPhone,
    email: optionalEmail,
    website: optionalUrl,
    address: optional(250),
    note: optional(500),
  }),
  LOCATION: z.object({
    latitude: coordinate(-90, 90),
    longitude: coordinate(-180, 180),
    label: optional(120),
  }),
  EVENT: z
    .object({
      title: required(150),
      start: dateTime,
      end: dateTime,
      location: optional(250),
      description: optional(1000),
    })
    .refine((v) => Date.parse(v.end) >= Date.parse(v.start), { message: "endBeforeStart", path: ["end"] }),
} satisfies Record<QrContentType, z.ZodType>;

export type QrContentData = { [K in QrContentType]: z.infer<(typeof contentSchemas)[K]> };
export type QrContent = { [K in QrContentType]: { contentType: K; data: QrContentData[K] } }[QrContentType];

/** Valores do formulário: tudo texto (o schema converte números e limpa vazios). */
export type ContentDraft = Record<string, string | boolean | undefined>;

export type ContentParse =
  | { success: true; content: QrContent }
  | { success: false; errors: Record<string, ContentErrorKey> };

export function parseContent(contentType: QrContentType, draft: ContentDraft): ContentParse {
  const result = contentSchemas[contentType].safeParse(draft);
  if (result.success) return { success: true, content: { contentType, data: result.data } as QrContent };
  const errors: Record<string, ContentErrorKey> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (!errors[key]) {
      errors[key] = (["required", "tooLong", "invalidPhone", "invalidEmail", "invalidUrl", "invalidDate", "invalidNumber", "passwordRequired", "endBeforeStart"] as const).includes(
        issue.message as ContentErrorKey,
      )
        ? (issue.message as ContentErrorKey)
        : "required";
    }
  }
  return { success: false, errors };
}

const digits = (value: string) => value.replace(/[^0-9]/g, "");
const compactPhone = (value: string) => (value.trim().startsWith("+") ? "+" : "") + digits(value);
const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");
const escapeVText = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDate = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Mesma codificação do backend (encodeQrContent). */
export function encodeContent(content: QrContent): string {
  switch (content.contentType) {
    case "URL":
      return content.data.url.trim();
    case "TEXT":
      return content.data.text;
    case "EMAIL": {
      const params = new URLSearchParams();
      if (content.data.subject) params.set("subject", content.data.subject);
      if (content.data.body) params.set("body", content.data.body);
      const query = params.toString().replace(/\+/g, "%20");
      return `mailto:${content.data.to}${query ? `?${query}` : ""}`;
    }
    case "PHONE":
      return `tel:${compactPhone(content.data.phone)}`;
    case "SMS":
      return `SMSTO:${compactPhone(content.data.phone)}:${content.data.message ?? ""}`;
    case "WHATSAPP": {
      const message = content.data.message ? `?text=${encodeURIComponent(content.data.message)}` : "";
      return `https://wa.me/${digits(content.data.phone)}${message}`;
    }
    case "WIFI": {
      const { ssid, encryption, password, hidden } = content.data;
      const parts = [`T:${encryption}`, `S:${escapeWifi(ssid)}`];
      if (encryption !== "nopass" && password) parts.push(`P:${escapeWifi(password)}`);
      if (hidden) parts.push("H:true");
      return `WIFI:${parts.join(";")};;`;
    }
    case "VCARD": {
      const d = content.data;
      const fullName = [d.firstName, d.lastName].filter(Boolean).join(" ");
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeVText(d.lastName ?? "")};${escapeVText(d.firstName)};;;`, `FN:${escapeVText(fullName)}`];
      if (d.organization) lines.push(`ORG:${escapeVText(d.organization)}`);
      if (d.jobTitle) lines.push(`TITLE:${escapeVText(d.jobTitle)}`);
      if (d.mobile) lines.push(`TEL;TYPE=CELL:${compactPhone(d.mobile)}`);
      if (d.phone) lines.push(`TEL;TYPE=WORK,VOICE:${compactPhone(d.phone)}`);
      if (d.email) lines.push(`EMAIL;TYPE=INTERNET:${d.email}`);
      if (d.website) lines.push(`URL:${d.website}`);
      if (d.address) lines.push(`ADR;TYPE=WORK:;;${escapeVText(d.address)};;;;`);
      if (d.note) lines.push(`NOTE:${escapeVText(d.note)}`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
    case "LOCATION":
      return `https://www.google.com/maps/search/?api=1&query=${content.data.latitude},${content.data.longitude}`;
    case "EVENT": {
      const d = content.data;
      const lines = ["BEGIN:VEVENT", `SUMMARY:${escapeVText(d.title)}`, `DTSTART:${icsDate(d.start)}`, `DTEND:${icsDate(d.end)}`];
      if (d.location) lines.push(`LOCATION:${escapeVText(d.location)}`);
      if (d.description) lines.push(`DESCRIPTION:${escapeVText(d.description)}`);
      lines.push("END:VEVENT");
      return lines.join("\n");
    }
  }
}

/** Valores iniciais de cada tipo (o que o formulário mostra vazio). */
export const EMPTY_DRAFTS: Record<QrContentType, ContentDraft> = {
  URL: { url: "" },
  TEXT: { text: "" },
  EMAIL: { to: "", subject: "", body: "" },
  PHONE: { phone: "" },
  SMS: { phone: "", message: "" },
  WHATSAPP: { phone: "", message: "" },
  WIFI: { ssid: "", encryption: "WPA", password: "", hidden: false },
  VCARD: { firstName: "", lastName: "", organization: "", jobTitle: "", mobile: "", phone: "", email: "", website: "", address: "", note: "" },
  LOCATION: { latitude: "", longitude: "", label: "" },
  EVENT: { title: "", start: "", end: "", location: "", description: "" },
};

/** `contentData` guardado → valores do formulário (números e datas como texto). */
export function draftFromData(contentType: QrContentType, data: unknown): ContentDraft {
  const base = { ...EMPTY_DRAFTS[contentType] };
  if (!data || typeof data !== "object") return base;
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (!(key in base)) continue;
    if (typeof value === "boolean") base[key] = value;
    else if (typeof value === "number") base[key] = String(value);
    else if (typeof value === "string") {
      // `datetime-local` quer "AAAA-MM-DDTHH:MM" na hora local.
      if ((key === "start" || key === "end") && !Number.isNaN(Date.parse(value))) {
        const d = new Date(value);
        const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
        base[key] = local.toISOString().slice(0, 16);
      } else base[key] = value;
    }
  }
  return base;
}

/** Converte as datas `datetime-local` (sem fuso) em ISO com o fuso do browser antes de enviar. */
export function toApiData(content: QrContent): unknown {
  if (content.contentType !== "EVENT") return content.data;
  const iso = (v: string) => new Date(v).toISOString();
  return { ...content.data, start: iso(content.data.start), end: iso(content.data.end) };
}

/** Uma linha legível do conteúdo (listas e cartões), em vez do texto codificado no QR. */
export function summarizeContent(contentType: QrContentType | null | undefined, data: unknown): string | null {
  if (!contentType || !data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const s = (key: string) => (typeof d[key] === "string" ? (d[key] as string) : "");
  switch (contentType) {
    case "URL":
      return s("url");
    case "TEXT":
      return s("text").replace(/\s+/g, " ");
    case "EMAIL":
      return s("to");
    case "PHONE":
    case "SMS":
    case "WHATSAPP":
      return s("phone");
    case "WIFI":
      return s("ssid");
    case "VCARD":
      return [s("firstName"), s("lastName")].filter(Boolean).join(" ") || s("organization");
    case "LOCATION":
      return s("label") || `${d.latitude}, ${d.longitude}`;
    case "EVENT":
      return s("title");
  }
}
