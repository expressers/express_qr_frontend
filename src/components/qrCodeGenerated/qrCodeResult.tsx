import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Download } from "lucide-react";
import { Button, Spinner } from "../ui";
import { useGetQrDownload, useLang } from "@/hooks";
import type { PublicQrInput, QrFormat } from "@/service/api";

type QrCodeResultProps = {
  /** Data URL (or URL) of the generated image. */
  qrcode: string;
  /** Download anónimo: o servidor gera o ficheiro a partir do conteúdo. */
  source: PublicQrInput;
};

/** Inline reveal of the anonymous QR: preview plus PNG / SVG / PDF download and a save-to-account link. */
function QrCodeResult({ qrcode, source }: QrCodeResultProps) {
  const { downloadImg, isLoading } = useGetQrDownload();
  const [pending, setPending] = useState<QrFormat | null>(null);
  const { translations } = useLang();
  const t = translations.components.FormGeneratorQrc;

  async function handleDownload(format: QrFormat) {
    setPending(format);
    await downloadImg(source, format);
    setPending(null);
  }

  const busy = (format: QrFormat) => isLoading && pending === format;

  return (
    <div className="qr-reveal flex h-full flex-col gap-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold tracking-tight">{t.readyTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.readyDescription}</p>
      </div>

      <div className="mx-auto aspect-square w-full max-w-[13rem] overflow-hidden rounded-lg border border-border bg-white p-2.5">
        <img src={qrcode} alt={t.imageAlt} className="size-full object-contain" />
      </div>

      <div className="space-y-2">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={isLoading}
          aria-label={`${t.download} PNG`}
          onClick={() => handleDownload("png")}>
          {busy("png") ? <Spinner /> : <Download />}
          {t.download} PNG
        </Button>
        <div className="grid grid-cols-2 gap-2">
          {(["svg", "pdf"] as const).map((format) => (
            <Button
              key={format}
              type="button"
              variant="outline"
              disabled={isLoading}
              aria-label={`${t.download} ${format.toUpperCase()}`}
              onClick={() => handleDownload(format)}>
              {busy(format) && <Spinner />}
              {format.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      {/* Chamada para criar conta: entra depois do QR e tem um brilho que passa de tempos a
          tempos (desligado com "reduzir movimento"). */}
      <div className="signup-cta rounded-xl border border-foreground/15 bg-foreground p-4 text-background">
        <p className="text-sm font-semibold leading-snug">{t.ctaTitle}</p>
        <p className="mt-1 text-xs leading-relaxed text-background/75">{t.ctaBody}</p>
        <Link
          to="/auth/signup"
          className="signup-cta-button relative mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 overflow-hidden rounded-lg bg-brand px-3 text-sm font-semibold text-brand-foreground transition-transform duration-(--dur-fast) ease-(--ease-out) active:scale-[.97]">
          {t.ctaButton}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

export { QrCodeResult };
