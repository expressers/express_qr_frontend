import { useCallback, useMemo, useState } from "react";

import {
  EMPTY_DRAFTS,
  QR_CONTENT_TYPES,
  encodeContent,
  parseContent,
  summarizeContent,
  type ContentDraft,
  type ContentErrorKey,
  type QrContent,
  type QrContentType,
} from "@/lib/qr/qrContent";
import type { QrDesign } from "@/lib/qr/QrDesign";

/** O mesmo teto do backend (MAX_ENCODED_LENGTH): acima disto o QR fica ilegível. */
export const MAX_ENCODED_LENGTH = 2000;

const freshDrafts = () =>
  Object.fromEntries(QR_CONTENT_TYPES.map((type) => [type, { ...EMPTY_DRAFTS[type] }])) as Record<QrContentType, ContentDraft>;

/** Nada escrito (ignora as escolhas com valor por defeito, como a segurança do Wi-Fi). */
const isBlank = (draft: ContentDraft) =>
  Object.entries(draft).every(([key, value]) => key === "encryption" || typeof value !== "string" || value.trim() === "");

/**
 * Estado do conteúdo do QR: tipo escolhido e um rascunho por tipo (trocar de tipo
 * não apaga o que já foi escrito). Os erros só aparecem depois da primeira tentativa de guardar.
 */
export function useQrContentDraft(initialType: QrContentType = "URL", initialDraft?: ContentDraft) {
  const [contentType, setContentType] = useState<QrContentType>(initialType);
  const [drafts, setDrafts] = useState(() => {
    const all = freshDrafts();
    if (initialDraft) all[initialType] = { ...all[initialType], ...initialDraft };
    return all;
  });
  const [showErrors, setShowErrors] = useState(false);

  const draft = drafts[contentType];
  const setDraft = useCallback(
    (next: ContentDraft) => setDrafts((all) => ({ ...all, [contentType]: next })),
    [contentType],
  );

  const parsed = useMemo(() => parseContent(contentType, draft), [contentType, draft]);
  const encoded = useMemo(() => {
    if (!parsed.success) return null;
    try {
      return encodeContent(parsed.content);
    } catch {
      return null;
    }
  }, [parsed]);

  const summary = parsed.success ? summarizeContent(parsed.content.contentType, parsed.content.data) : null;
  const tooDense = encoded !== null && encoded.length > MAX_ENCODED_LENGTH;
  const blank = isBlank(draft);
  const errors: Partial<Record<string, ContentErrorKey>> = showErrors && !parsed.success ? parsed.errors : {};

  /** Conteúdo válido pronto a enviar, ou `null` (e passa a mostrar os erros). */
  const validate = useCallback((): QrContent | null => {
    setShowErrors(true);
    return parsed.success && !tooDense ? parsed.content : null;
  }, [parsed, tooDense]);

  const reset = useCallback(() => {
    setDrafts(freshDrafts());
    setShowErrors(false);
  }, []);

  return {
    contentType,
    setContentType,
    draft,
    setDraft,
    errors,
    encoded,
    summary,
    tooDense,
    blank,
    validate,
    reset,
    showErrors,
  };
}

/** O design sem o que o plano não permite (cores, gradiente, logótipo). Formas e moldura ficam. */
export function designForPlan(design: QrDesign, canCustomize: boolean): QrDesign {
  if (canCustomize) return design;
  return { ...design, dark: "#000000", light: "#FFFFFF", gradient: null, eyeColor: null, logo: null };
}

/** Preto sobre branco, quadrados, sem logótipo nem moldura: não vale a pena enviar. */
export function isPlainDesign(design: QrDesign): boolean {
  return (
    design.dark.toUpperCase() === "#000000" &&
    design.light.toUpperCase() === "#FFFFFF" &&
    !design.gradient &&
    !design.eyeColor &&
    (design.dotStyle ?? "square") === "square" &&
    (design.eyeFrameStyle ?? "square") === "square" &&
    (design.eyeBallStyle ?? "square") === "square" &&
    !design.logo &&
    !design.frame
  );
}

/** Remove chaves vazias para o pedido (o backend aceita `null`, mas o pedido fica mais limpo). */
export function compactDesign(design: QrDesign): QrDesign {
  return Object.fromEntries(Object.entries(design).filter(([, value]) => value !== null && value !== undefined)) as QrDesign;
}
