import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Lock, QrCode } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/hooks";
import { useQrContentDraft } from "@/hooks/use_qrContentDraft";
import { toApiData, type QrContentType } from "@/lib/qr/qrContent";
import { qrCodeService, type PublicQrInput, type PublicStaticQr } from "@/service/api";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils";
import { Button, Spinner } from "../ui";
import { ContentFields } from "../qrContent/contentFields";
import { CONTENT_TYPE_ICONS } from "../qrContent/contentTypeIcons";
import { QrCodeResult } from "../qrCodeGenerated";

/**
 * Tipos sem conta: estáticos, gerados a partir do conteúdo e sem nada guardado no servidor.
 * Os avançados (cartão de visita, evento, localização, SMS) ficam como motivo para criar conta.
 */
const FREE_TYPES = ["URL", "TEXT", "WIFI", "WHATSAPP", "EMAIL", "PHONE"] as const satisfies readonly QrContentType[];
const ACCOUNT_TYPES = ["VCARD", "EVENT", "LOCATION"] as const satisfies readonly QrContentType[];

function FormGeneratorQrc() {
  const { translations } = useLang();
  const t = translations.components.FormGeneratorQrc;
  const tTypes = translations.components.QrContent.types;
  const labelId = useId();
  const refs = useRef<Partial<Record<QrContentType, HTMLButtonElement | null>>>({});

  const content = useQrContentDraft("URL");
  const [result, setResult] = useState<(PublicStaticQr & { source: PublicQrInput }) | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  // Em ecrãs estreitos o resultado fica abaixo do formulário: leva-o à vista.
  useEffect(() => {
    if (!result || window.matchMedia("(min-width: 1024px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [result]);

  function choose(type: QrContentType) {
    content.setContentType(type);
  }

  function onKeyDown(event: KeyboardEvent, type: (typeof FREE_TYPES)[number]) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const step = keys[event.key];
    if (!step) return;
    event.preventDefault();
    const index = FREE_TYPES.indexOf(type);
    const next = FREE_TYPES[(index + step + FREE_TYPES.length) % FREE_TYPES.length];
    choose(next);
    refs.current[next]?.focus();
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const valid = content.validate();
    if (!valid) {
      if (content.tooDense) toast.error(t.validation.tooLong);
      return;
    }
    const source: PublicQrInput = { contentType: valid.contentType, content: toApiData(valid) };
    try {
      setIsLoading(true);
      const generated = await qrCodeService.generatePublicStatic(source);
      setResult({ ...generated, source });
      toast.success(t.success);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-label={t.title}
      className="grid w-full gap-6 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-card sm:p-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <form onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-5">
        <div className="space-y-2">
          <span id={labelId} className="block text-sm font-medium">
            {t.typesLabel}
          </span>
          <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {FREE_TYPES.map((type) => {
              const Icon = CONTENT_TYPE_ICONS[type];
              const selected = content.contentType === type;
              return (
                <button
                  key={type}
                  ref={(el) => {
                    refs.current[type] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => choose(type)}
                  onKeyDown={(event) => onKeyDown(event, type)}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) active:scale-[.97]",
                    selected
                      ? "bg-card text-foreground shadow-card"
                      : "text-muted-foreground [@media(hover:hover)]:hover:text-foreground",
                  )}>
                  <Icon className="size-3.5" aria-hidden />
                  {tTypes[type].label}
                </button>
              );
            })}
          </div>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden />
            <span>
              {t.accountTypes.replace(
                "{types}",
                ACCOUNT_TYPES.map((type) => tTypes[type].label.toLowerCase()).join(", "),
              )}
            </span>
            <Link to="/auth/signup" className="font-medium text-foreground underline underline-offset-4">
              {t.accountTypesCta}
            </Link>
          </p>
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
            {t.validation.tooLong}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base sm:w-44"
          disabled={isLoading}
          aria-busy={isLoading}>
          {isLoading && <Spinner />}
          {t.button}
        </Button>
      </form>

      {/* Resultado: dica vazia no desktop; em ecrãs pequenos só aparece depois de gerar. */}
      <div
        ref={resultRef}
        aria-live="polite"
        className={
          result
            ? "scroll-mt-24 lg:border-l lg:border-border lg:pl-6"
            : "hidden lg:block lg:border-l lg:border-border lg:pl-6"
        }>
        {result ? (
          <QrCodeResult key={result.dataUrl} qrcode={result.dataUrl} source={result.source} />
        ) : (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input text-center">
            <QrCode className="size-8 text-subtle-foreground" aria-hidden="true" strokeWidth={1.25} />
            <p className="max-w-[11rem] text-sm text-subtle-foreground">{t.empty}</p>
          </div>
        )}
      </div>
    </section>
  );
}

export { FormGeneratorQrc };
