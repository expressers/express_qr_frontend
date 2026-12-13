import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import { qrCodeService, type QrCode } from "@/service/api";
import { applyFieldErrors, clearQrCaches, getErrorCode, getErrorMessage, parseTags } from "@/utils";
import { qrDescriptionSchema, qrTitleSchema } from "@/utils/qrSchema";
import { isDynamicCapable, toApiData, type QrContentType } from "@/lib/qr/qrContent";
import { DEFAULT_QR_DESIGN, hasEnoughContrast, type QrDesign } from "@/lib/qr/QrDesign";
import { compactDesign, designForPlan, isPlainDesign, useQrContentDraft } from "./use_qrContentDraft";
import { useLang } from "./use_Lang";

interface UseCreateQrcodeOptions {
  /** Corre depois de cada tentativa (ex.: atualizar o uso do plano). */
  onSettled?: () => void;
  /** Cores e logótipo do plano (`customColors` / `customLogo`): sem eles nunca vão no pedido. */
  canCustomize?: boolean;
}

function useCreateQrcode({ onSettled, canCustomize = false }: UseCreateQrcodeOptions = {}) {
  const navigate = useNavigate();
  const { translations } = useLang();
  const t = translations.components.CreateQrcode;
  const [data, setData] = useState<QrCode | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [design, setDesign] = useState<QrDesign>({ ...DEFAULT_QR_DESIGN });
  const [folderId, setFolderId] = useState<string | null>(null);
  const content = useQrContentDraft("URL");

  const effectiveDesign = designForPlan(design, canCustomize);
  const designValid =
    hasEnoughContrast(effectiveDesign) && (!effectiveDesign.frame || effectiveDesign.frame.text.trim().length > 0);

  const m = {
    requiredTitle: t.validation.requiredTitle,
    minTitle: t.validation.minTitle,
    maxTitle: t.validation.maxTitle,
    maxDescription: t.validation.maxDescription,
    requiredContent: t.validation.requiredContent,
    contentTooLong: translations.errors.CONTENT_TOO_LONG,
    requiredUrl: t.validation.requiredUrl,
    invalidUrl: t.validation.invalidUrl,
  };
  const schema = z.object({
    title: qrTitleSchema(m),
    description: qrDescriptionSchema(m),
    tags: z.string().optional(),
    type: z.enum(["STATIC", "DYNAMIC"], { message: t.validation.requiredType }),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "", tags: "", type: "STATIC" },
  });

  /** Ao mudar para um tipo de conteúdo que não pode ser dinâmico, o QR passa a estático. */
  function setContentType(next: QrContentType) {
    content.setContentType(next);
    if (!isDynamicCapable(next) && form.getValues("type") === "DYNAMIC") form.setValue("type", "STATIC");
  }

  async function onSubmit(value: z.infer<typeof schema>) {
    const parsed = content.validate();
    if (!parsed) {
      document.querySelector<HTMLElement>("[data-qr-content] [aria-invalid='true']")?.focus();
      return;
    }
    if (!designValid) {
      toast.error(t.colors.blocked);
      return;
    }
    const tags = parseTags(value.tags);
    const type = isDynamicCapable(parsed.contentType) ? value.type : "STATIC";

    try {
      setIsLoading(true);
      const created = await qrCodeService.create({
        type,
        title: value.title.trim(),
        contentType: parsed.contentType,
        content: toApiData(parsed),
        ...(value.description?.trim() && { description: value.description.trim() }),
        ...(tags.length > 0 && { tags }),
        ...(!isPlainDesign(effectiveDesign) && { design: compactDesign(effectiveDesign) }),
        ...(folderId && { folderId }),
      });
      setData(created);
      clearQrCaches();
      form.reset({ title: "", description: "", tags: "", type });
      content.reset();
      toast.success(t.validation.toastSucces);
    } catch (error) {
      if (getErrorCode(error) === "PLAN_LIMIT_EXCEEDED") {
        toast.error(translations.errors.PLAN_LIMIT_EXCEEDED, {
          action: { label: t.validation.btnAction, onClick: () => navigate("/subscriber") },
        });
      } else {
        applyFieldErrors(
          error,
          form.setError,
          { title: "title", description: "description", tags: "tags", type: "type" },
          translations.errors.FIELD_INVALID,
        );
        toast.error(getErrorMessage(error, translations.errors, t.validation.toastError));
      }
    } finally {
      setIsLoading(false);
      onSettled?.();
    }
  }

  return {
    onSubmit,
    form,
    isLoading,
    data,
    content: { ...content, setContentType },
    design,
    setDesign,
    effectiveDesign,
    designValid,
    folderId,
    setFolderId,
  };
}

export { useCreateQrcode };
