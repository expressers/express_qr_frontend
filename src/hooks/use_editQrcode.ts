import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import { qrCodeService, type QrCode, type UpdateQrCodeInput } from "@/service/api";
import { applyFieldErrors, clearQrCaches, getErrorMessage, isHttpUrl, parseTags } from "@/utils";
import { qrDescriptionSchema, qrTitleSchema } from "@/utils/qrSchema";
import { draftFromData, toApiData, type ContentDraft, type QrContentType } from "@/lib/qr/qrContent";
import { DEFAULT_QR_DESIGN, hasEnoughContrast, parseStoredDesign, type QrDesign } from "@/lib/qr/QrDesign";
import { compactDesign, designForPlan, isPlainDesign, useQrContentDraft } from "./use_qrContentDraft";
import { useLang } from "./use_Lang";

/** Tipo e rascunho iniciais; QRs antigos (sem `contentType`) passam a URL ou texto. */
function initialContent(qrcode: QrCode): { type: QrContentType; draft: ContentDraft } {
  if (qrcode.contentType && qrcode.contentData) {
    return { type: qrcode.contentType, draft: draftFromData(qrcode.contentType, qrcode.contentData) };
  }
  if (qrcode.type === "DYNAMIC") return { type: "URL", draft: { url: qrcode.targetUrl ?? "" } };
  const text = qrcode.staticContent ?? "";
  return isHttpUrl(text) ? { type: "URL", draft: { url: text } } : { type: "TEXT", draft: { text } };
}

const designKey = (design: QrDesign) => JSON.stringify(compactDesign(design));

/**
 * Edição de um QR guardado. O tipo (estático/dinâmico) não muda; o conteúdo, o
 * design e a pasta só vão no pedido quando mudaram. `isActive` desativa o redirecionamento.
 */
function useEditQrcode(qrcode: QrCode, { canCustomize = false }: { canCustomize?: boolean } = {}) {
  const { translations } = useLang();
  const t = translations.pages.QrcodeEdit;
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const isDynamic = qrcode.type === "DYNAMIC";

  const initial = useMemo(() => initialContent(qrcode), [qrcode]);
  const content = useQrContentDraft(initial.type, initial.draft);

  const savedDesign = useMemo(() => parseStoredDesign(qrcode.design) ?? { ...DEFAULT_QR_DESIGN }, [qrcode.design]);
  const [design, setDesign] = useState<QrDesign>(savedDesign);
  const effectiveDesign = designForPlan(design, canCustomize);
  const designChanged = designKey(effectiveDesign) !== designKey(savedDesign);
  const designValid =
    hasEnoughContrast(effectiveDesign) && (!effectiveDesign.frame || effectiveDesign.frame.text.trim().length > 0);

  const [folderId, setFolderId] = useState<string | null>(qrcode.folderId ?? null);

  // O conteúdo mudou se o texto codificado for diferente do inicial (ou se o tipo mudou).
  const [initialEncoded] = useState(() => content.encoded);
  const contentChanged = content.contentType !== initial.type || content.encoded !== initialEncoded;

  const m = {
    requiredTitle: t.validation.requiredTitle,
    minTitle: t.validation.minTitle,
    maxTitle: t.validation.maxTitle,
    maxDescription: t.validation.maxDescription,
    requiredContent: t.validation.requiredContent,
    contentTooLong: translations.errors.CONTENT_TOO_LONG,
    requiredUrl: t.validation.requiredLink,
    invalidUrl: t.validation.invalidLink,
  };
  const schema = z.object({
    title: qrTitleSchema(m),
    description: qrDescriptionSchema(m),
    tags: z.string().optional(),
    isActive: z.boolean(),
  });
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: qrcode.title ?? "",
      tags: Array.isArray(qrcode.tags) ? qrcode.tags.join(", ") : "",
      description: qrcode.description ?? "",
      isActive: qrcode.isActive ?? true,
    },
  });

  async function onSubmit(value: FormValues) {
    const parsed = contentChanged ? content.validate() : null;
    if (contentChanged && !parsed) {
      document.querySelector<HTMLElement>("[data-qr-content] [aria-invalid='true']")?.focus();
      return;
    }
    if (designChanged && !designValid) {
      toast.error(translations.components.CreateQrcode.colors.blocked);
      return;
    }
    const payload: UpdateQrCodeInput = {
      title: value.title,
      description: value.description?.trim() ?? "",
      tags: parseTags(value.tags),
      isActive: value.isActive,
      ...(parsed && { contentType: parsed.contentType, content: toApiData(parsed) }),
      ...(designChanged && { design: isPlainDesign(effectiveDesign) ? null : compactDesign(effectiveDesign) }),
      ...(folderId !== (qrcode.folderId ?? null) && { folderId }),
    };

    try {
      setIsLoading(true);
      await qrCodeService.update(qrcode.id, payload);
      clearQrCaches();
      toast.success(t.toastSuccess);
      navigate("/dashboard/my-qrcodes");
    } catch (error) {
      applyFieldErrors(
        error,
        form.setError,
        { title: "title", description: "description", tags: "tags" },
        translations.errors.FIELD_INVALID,
      );
      toast.error(getErrorMessage(error, translations.errors, t.toastError));
    } finally {
      setIsLoading(false);
    }
  }

  return {
    form,
    onSubmit,
    isLoading,
    isDynamic,
    content,
    contentChanged,
    design,
    setDesign,
    effectiveDesign,
    designChanged,
    designValid,
    folderId,
    setFolderId,
  };
}

export { useEditQrcode };
