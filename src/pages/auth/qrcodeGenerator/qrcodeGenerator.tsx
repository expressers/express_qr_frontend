import { useWatch } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Download, Info, List } from "lucide-react";

import {
  Input,
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Button,
  Textarea,
  QrCodeGenerated,
  Spinner,
} from "@/components";
import { QrTypeBadge } from "@/components/cardQrcode";
import { QrTypeSelector } from "@/components/createQrcode";
import { QrPreviewPanel } from "@/components/previewQRCode";
import { ContentFields, ContentTypePicker } from "@/components/qrContent";
import { QrDesignPanel } from "@/components/qrDesign";
import { FolderSelect } from "@/components/folders";
import { useCreateQrcode, useGetMeplan, useLang } from "@/hooks";
import { getImageUrl } from "@/config";
import { getTypeUsage, previewContent } from "@/utils";
import { isDynamicCapable, summarizeContent } from "@/lib/qr/qrContent";
import { Notice } from "@/components/notice";

function QrcodeGenerator() {
  const { data: myPlan, isLoading: isLoadingPlan, refetch: refetchPlan } = useGetMeplan();
  const features = myPlan?.plan.features;
  const canCustomize = features?.customColors === true || features?.customLogo === true;
  const { onSubmit, form, isLoading, data, content, design, setDesign, effectiveDesign, designValid, folderId, setFolderId } =
    useCreateQrcode({ onSettled: refetchPlan, canCustomize });
  const { translations } = useLang();
  const t = translations.components.CreateQrcode;
  const tc = translations.components.QrContent;
  const [isOpenDownload, setIsOpenDownload] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const selectedType = useWatch({ control: form.control, name: "type" });
  const draftTitle = useWatch({ control: form.control, name: "title" });
  const dynamicCapable = isDynamicCapable(content.contentType);
  const qrType = dynamicCapable ? selectedType : "STATIC";
  const selectedAtLimit = getTypeUsage(myPlan, qrType).atLimit;

  // O formulário limpa-se depois de criar: enquanto nada for escrito, o painel mostra o QR criado.
  const showResult = !!data && !draftTitle && content.blank;

  useEffect(() => {
    if (data) previewRef.current?.scrollIntoView({ block: "nearest" });
  }, [data]);

  const live =
    qrType === "DYNAMIC"
      ? previewContent({ type: "DYNAMIC", draft: "" })
      : content.encoded && !content.tooDense
        ? { content: content.encoded, sample: false }
        : previewContent({ type: "STATIC", draft: "" });
  const liveHint = live.sample ? t.preview.liveSample : qrType === "DYNAMIC" ? t.preview.liveDynamic : t.preview.liveStatic;

  const resultContent = data
    ? (summarizeContent(data.contentType, data.contentData) ?? data.targetUrl ?? data.staticContent ?? "")
    : "";
  const draftLink = content.summary ?? "";

  return (
    <div className="mx-auto max-w-6xl">
      {data && (
        <QrCodeGenerated
          id={data.id}
          slug={data.slug}
          isOpen={isOpenDownload}
          setIsOpen={setIsOpenDownload}
          qrcode={getImageUrl(data.imageUrl ?? undefined)}
        />
      )}

      <header className="mb-8 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-12">
        <Form {...form}>
          <form id="qr-generator-form" noValidate className="w-full max-w-2xl space-y-8" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-5" data-qr-content>
              <div className="space-y-2.5">
                <span id="qr-content-type" className="block text-sm leading-none font-medium select-none">
                  {tc.typeLabel}
                </span>
                <ContentTypePicker labelledBy="qr-content-type" value={content.contentType} onChange={content.setContentType} />
              </div>
              <ContentFields
                contentType={content.contentType}
                draft={content.draft}
                onChange={content.setDraft}
                errors={content.errors}
              />
              {content.tooDense && (
                <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {tc.errors.tooDense}
                </p>
              )}
            </div>

            {dynamicCapable ? (
              <FormField
                control={form.control}
                name="type"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <span id="qr-type-label" className="text-sm leading-none font-medium select-none">
                      {t.select.fieldLabel}
                    </span>
                    <QrTypeSelector
                      labelledBy="qr-type-label"
                      value={field.value}
                      onChange={field.onChange}
                      myPlan={myPlan}
                      isLoading={isLoadingPlan}
                      invalid={!!fieldState.error}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                {tc.dynamicUnavailable}
              </p>
            )}

            <div className="space-y-6 border-t pt-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.form.titleLabel}</FormLabel>
                    <FormControl>
                      <Input placeholder={t.form.titlePlaceholder} type="text" autoComplete="off" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FolderSelect value={folderId} onChange={setFolderId} />
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.form.tagsLabel}</FormLabel>
                    <FormControl>
                      <Input placeholder={t.form.tagsPlaceholder} type="text" autoComplete="off" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t.form.descriptionLabel}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t.form.descriptionPlaceholder} className="min-h-24 resize-y" rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <QrDesignPanel
              design={design}
              onChange={setDesign}
              access={isLoadingPlan ? "loading" : canCustomize ? "enabled" : "locked"}
            />

            {/* Guardar fixo acima da barra inferior no telemóvel; no computador largo fica debaixo da caixa do código QR. */}
            <div className="sticky bottom-[calc(var(--mobile-nav-h)+env(safe-area-inset-bottom))] z-(--z-header) -mx-4 flex flex-col gap-2 border-t bg-background px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 xl:hidden">
              {selectedAtLimit && (
                <Notice tone="warning" className="p-3">
                  {translations.errors.PLAN_LIMIT_EXCEEDED}{" "}
                  <Link to="/subscriber" className="font-semibold text-foreground underline underline-offset-4">
                    {t.usage.upgrade}
                  </Link>
                </Notice>
              )}
              <Button
                type="submit"
                size="lg"
                className="w-full md:w-auto md:self-start"
                disabled={isLoading || selectedAtLimit || !designValid}>
                {isLoading && <Spinner />}
                {t.button.generate}
              </Button>
            </div>
          </form>
        </Form>

        <aside ref={previewRef} className="w-full max-w-sm xl:sticky xl:top-24 xl:max-w-none">
          <QrPreviewPanel
            emptyHint={t.preview.empty}
            live={{ content: live.content, design: effectiveDesign, hint: liveHint, sample: live.sample }}
            image={showResult ? getImageUrl(data?.imageUrl ?? undefined) : null}
            title={showResult ? (data?.title ?? "") : draftTitle}
            link={showResult ? resultContent : draftLink}
            badges={<QrTypeBadge type={showResult && data ? data.type : qrType} />}
            actions={
              showResult ? (
                <>
                  <Button onClick={() => setIsOpenDownload(true)}>
                    <Download aria-hidden />
                    {t.preview.download}
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/dashboard/my-qrcodes">
                      <List aria-hidden />
                      {t.preview.view}
                    </Link>
                  </Button>
                </>
              ) : undefined
            }
          />
          {!showResult && (
            <div className="mt-4 hidden flex-col gap-2 xl:flex">
              {selectedAtLimit && (
                <Notice tone="warning" className="p-3">
                  {translations.errors.PLAN_LIMIT_EXCEEDED}{" "}
                  <Link to="/subscriber" className="font-semibold text-foreground underline underline-offset-4">
                    {t.usage.upgrade}
                  </Link>
                </Notice>
              )}
              <Button
                type="submit"
                form="qr-generator-form"
                size="lg"
                className="w-full"
                disabled={isLoading || selectedAtLimit || !designValid}>
                {isLoading && <Spinner />}
                {t.button.generate}
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export { QrcodeGenerator };
