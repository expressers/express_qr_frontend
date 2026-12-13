import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ImagePlus, Lock, RotateCcw, Trash2 } from "lucide-react";

import { Button, Checkbox, Input, Spinner, Tabs, TabsContent, TabsList, TabsTrigger } from "../ui";
import { HexField } from "../qrColors/qrColors";
import { Segmented } from "../qrContent/segmented";
import { useLang } from "@/hooks";
import { cn } from "@/lib/utils";
import { renderQrSvg } from "@/lib/qr/qrRender";
import {
  DEFAULT_LOGO_SIZE,
  DEFAULT_QR_DESIGN,
  DOT_STYLES,
  EYE_BALL_STYLES,
  EYE_FRAME_STYLES,
  MAX_FRAME_TEXT,
  MAX_LOGO_SIZE,
  MIN_LOGO_SIZE,
  hasEnoughContrast,
  type FrameStyle,
  type QrDesign,
} from "@/lib/qr/QrDesign";
import { qrCodeService } from "@/service/api";

export type DesignAccess = "loading" | "locked" | "enabled";

interface QrDesignPanelProps {
  design: QrDesign;
  onChange: (design: QrDesign) => void;
  /** Cores, gradiente e logótipo (Pro/Premium). Forma e moldura são de todos os planos. */
  access: DesignAccess;
  className?: string;
}

const MAX_LOGO_BYTES = 512 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const SAMPLE = "https://qr.expressers.ao";

/** Miniatura SVG real (mesmo renderer da pré-visualização), em cinzento-escuro sobre transparente. */
function Thumb({ design }: { design: QrDesign }) {
  const src = useMemo(() => {
    const { svg } = renderQrSvg(SAMPLE, design, { size: 64, margin: 0 });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [design]);
  return <img src={src} alt="" aria-hidden width={44} height={44} className="size-11 rounded-sm" draggable={false} />;
}

function Group({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5">
      <span id={id} className="block text-sm leading-none font-medium select-none">
        {label}
      </span>
      {children}
    </div>
  );
}

function ContrastWarning({ text }: { text: string }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

/** Aspeto do QR em quatro separadores: forma, cor, logótipo e moldura. */
function QrDesignPanel({ design, onChange, access, className }: QrDesignPanelProps) {
  const { translations } = useLang();
  const t = translations.components.QrDesign;
  const tc = translations.components.CreateQrcode.colors;
  const base = useId();
  const locked = access !== "enabled";
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoState, setLogoState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const set = (patch: Partial<QrDesign>) => onChange({ ...design, ...patch });
  const plain: QrDesign = { dark: "#000000", light: "#FFFFFF" };

  const colorsOk = hasEnoughContrast({ dark: design.dark, light: design.light, gradient: design.gradient, eyeColor: design.eyeColor });
  const frameOk = !design.frame || hasEnoughContrast({ dark: "#000000", light: design.light, frame: design.frame });

  const hex = (key: string, label: string, value: string, onValue: (v: string) => void, disabled = locked) => (
    <HexField
      id={`${base}-${key}`}
      label={label}
      pickerLabel={tc.pickerLabel.replace("{name}", label)}
      invalidText={tc.hexInvalid}
      value={value}
      disabled={disabled}
      onChange={onValue}
    />
  );

  const lockedNote = (
    <p className="flex items-start gap-2 rounded-lg border border-input bg-muted/50 px-3 py-2.5 text-sm" role="note">
      <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        {t.locked} ·{" "}
        <Link to="/subscriber" className="rounded-sm font-medium underline underline-offset-4">
          {t.upgrade}
        </Link>
      </span>
    </p>
  );

  async function onLogoFile(file: File | undefined) {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) return setLogoState({ busy: false, error: t.logoType });
    if (file.size > MAX_LOGO_BYTES) return setLogoState({ busy: false, error: t.logoTooBig });
    setLogoState({ busy: true, error: null });
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const logo = await qrCodeService.normalizeLogo(dataUrl);
      set({ logo, logoSize: design.logoSize ?? DEFAULT_LOGO_SIZE });
      setLogoState({ busy: false, error: null });
    } catch {
      setLogoState({ busy: false, error: t.logoFailed });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const frameStyle: FrameStyle | "none" = design.frame?.style ?? "none";
  const gradientType = design.gradient?.type ?? "none";

  return (
    <section aria-labelledby={`${base}-title`} className={cn("min-w-0 space-y-5 border-t pt-6", className)}>
      <div className="space-y-1">
        <h3 id={`${base}-title`} className="text-base font-semibold">
          {t.title}
        </h3>
        <p className="text-sm text-muted-foreground">{t.description}</p>
      </div>

      <Tabs defaultValue="shape" className="gap-5">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="shape">{t.tabs.shape}</TabsTrigger>
          <TabsTrigger value="color">
            {t.tabs.color}
            {locked && <Lock aria-hidden className="size-3.5" />}
          </TabsTrigger>
          <TabsTrigger value="logo">
            {t.tabs.logo}
            {locked && <Lock aria-hidden className="size-3.5" />}
          </TabsTrigger>
          <TabsTrigger value="frame">{t.tabs.frame}</TabsTrigger>
        </TabsList>

        {/* Forma */}
        <TabsContent value="shape" className="space-y-6">
          <Group label={t.dots} id={`${base}-dots`}>
            <Segmented
              variant="tile"
              labelledBy={`${base}-dots`}
              value={design.dotStyle ?? "square"}
              onChange={(dotStyle) => set({ dotStyle })}
              options={DOT_STYLES.map((style) => ({
                value: style,
                label: (
                  <>
                    <Thumb design={{ ...plain, dotStyle: style }} />
                    {t.dotStyles[style]}
                  </>
                ),
              }))}
            />
          </Group>
          <div className="grid gap-6 lg:grid-cols-2">
            <Group label={t.eyeFrame} id={`${base}-eyeframe`}>
              <Segmented
                variant="tile"
                className="sm:grid-cols-3"
                labelledBy={`${base}-eyeframe`}
                value={design.eyeFrameStyle ?? "square"}
                onChange={(eyeFrameStyle) => set({ eyeFrameStyle })}
                options={EYE_FRAME_STYLES.map((style) => ({
                  value: style,
                  label: (
                    <>
                      <Thumb design={{ ...plain, eyeFrameStyle: style, eyeBallStyle: design.eyeBallStyle }} />
                      {t.eyeStyles[style]}
                    </>
                  ),
                }))}
              />
            </Group>
            <Group label={t.eyeBall} id={`${base}-eyeball`}>
              <Segmented
                variant="tile"
                className="sm:grid-cols-3"
                labelledBy={`${base}-eyeball`}
                value={design.eyeBallStyle ?? "square"}
                onChange={(eyeBallStyle) => set({ eyeBallStyle })}
                options={EYE_BALL_STYLES.map((style) => ({
                  value: style,
                  label: (
                    <>
                      <Thumb design={{ ...plain, eyeFrameStyle: design.eyeFrameStyle, eyeBallStyle: style }} />
                      {t.eyeStyles[style]}
                    </>
                  ),
                }))}
              />
            </Group>
          </div>
        </TabsContent>

        {/* Cor */}
        <TabsContent value="color">
          <fieldset disabled={locked} className="min-w-0 space-y-5 border-0 p-0">
            <legend className="sr-only">{t.tabs.color}</legend>
            {access === "locked" && lockedNote}
            <div className="grid gap-5 sm:grid-cols-2">
              {hex("dark", tc.dark, design.dark, (dark) => set({ dark }))}
              {hex("light", tc.light, design.light, (light) => set({ light }))}
            </div>

            <Group label={t.gradient} id={`${base}-gradient`}>
              <Segmented
                labelledBy={`${base}-gradient`}
                disabled={locked}
                value={gradientType}
                onChange={(type) =>
                  set({
                    gradient:
                      type === "none"
                        ? null
                        : { type, to: design.gradient?.to ?? "#333333", rotation: design.gradient?.rotation ?? 45 },
                  })
                }
                options={[
                  { value: "none", label: t.gradientNone },
                  { value: "linear", label: t.gradientLinear },
                  { value: "radial", label: t.gradientRadial },
                ]}
              />
            </Group>

            {design.gradient && (
              <div className="grid gap-5 sm:grid-cols-2">
                {hex("gradient-to", t.gradientTo, design.gradient.to, (to) => set({ gradient: { ...design.gradient!, to } }))}
                {design.gradient.type === "linear" && (
                  <div className="space-y-2">
                    <label htmlFor={`${base}-rotation`} className="flex justify-between text-sm leading-none font-medium select-none">
                      {t.rotation}
                      <span className="font-mono text-muted-foreground tabular-nums">{design.gradient.rotation}°</span>
                    </label>
                    <input
                      id={`${base}-rotation`}
                      type="range"
                      min={0}
                      max={360}
                      step={15}
                      value={design.gradient.rotation}
                      onChange={(event) => set({ gradient: { ...design.gradient!, rotation: Number(event.target.value) } })}
                      className="h-11 w-full cursor-pointer accent-foreground disabled:cursor-not-allowed md:h-10"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <label className="flex min-h-11 items-center gap-3 text-sm font-medium md:min-h-0">
                <Checkbox
                  checked={!design.eyeColor}
                  disabled={locked}
                  onCheckedChange={(checked) => set({ eyeColor: checked === true ? null : design.dark })}
                />
                {t.eyeColor}: {t.eyeColorSame.toLowerCase()}
              </label>
              {design.eyeColor && (
                <div className="sm:w-1/2 sm:pr-2.5">{hex("eye", t.eyeColor, design.eyeColor, (eyeColor) => set({ eyeColor }))}</div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {!colorsOk && <ContrastWarning text={t.colorContrastLow} />}
              {!locked && (design.dark !== DEFAULT_QR_DESIGN.dark || design.light !== DEFAULT_QR_DESIGN.light || design.gradient || design.eyeColor) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => set({ dark: "#000000", light: "#FFFFFF", gradient: null, eyeColor: null })}>
                  <RotateCcw aria-hidden />
                  {tc.reset}
                </Button>
              )}
            </div>
          </fieldset>
        </TabsContent>

        {/* Logótipo */}
        <TabsContent value="logo" className="space-y-5">
          {access === "locked" && lockedNote}
          <div className="flex flex-wrap items-center gap-4">
            <div
              aria-hidden
              className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-input bg-card">
              {design.logo ? (
                <img src={design.logo} alt="" className="size-16 object-contain" />
              ) : (
                <ImagePlus className="size-6 text-muted-foreground" strokeWidth={1.5} />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept={LOGO_TYPES.join(",")}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(event) => onLogoFile(event.target.files?.[0])}
              />
              <Button type="button" variant="outline" disabled={locked || logoState.busy} onClick={() => fileRef.current?.click()}>
                {logoState.busy ? <Spinner /> : <ImagePlus aria-hidden />}
                {logoState.busy ? t.logoUploading : design.logo ? t.logoReplace : t.logoUpload}
              </Button>
              {design.logo && !locked && (
                <Button type="button" variant="ghost" onClick={() => set({ logo: null })}>
                  <Trash2 aria-hidden />
                  {t.logoRemove}
                </Button>
              )}
            </div>
          </div>
          {logoState.error ? <ContrastWarning text={logoState.error} /> : <p className="text-sm text-muted-foreground">{t.logoHint}</p>}
          {design.logo && (
            <div className="space-y-2 sm:w-1/2">
              <label htmlFor={`${base}-logosize`} className="flex justify-between text-sm leading-none font-medium select-none">
                {t.logoSize}
                <span className="font-mono text-muted-foreground tabular-nums">
                  {Math.round((design.logoSize ?? DEFAULT_LOGO_SIZE) * 100)}%
                </span>
              </label>
              <input
                id={`${base}-logosize`}
                type="range"
                min={MIN_LOGO_SIZE}
                max={MAX_LOGO_SIZE}
                step={0.01}
                disabled={locked}
                value={design.logoSize ?? DEFAULT_LOGO_SIZE}
                onChange={(event) => set({ logoSize: Number(event.target.value) })}
                className="h-11 w-full cursor-pointer accent-foreground disabled:cursor-not-allowed md:h-10"
              />
            </div>
          )}
        </TabsContent>

        {/* Moldura */}
        <TabsContent value="frame" className="space-y-5">
          <Group label={t.tabs.frame} id={`${base}-frame`}>
            <Segmented
              labelledBy={`${base}-frame`}
              value={frameStyle}
              onChange={(style) =>
                set({
                  frame:
                    style === "none"
                      ? null
                      : {
                          style,
                          text: design.frame?.text ?? t.frameTextPlaceholder,
                          color: design.frame?.color ?? "#000000",
                          textColor: design.frame?.textColor ?? "#FFFFFF",
                        },
                })
              }
              options={(["none", "bottom", "top", "box"] as const).map((style) => ({ value: style, label: t.frameStyles[style] }))}
            />
          </Group>
          {design.frame && (
            <>
              <div className="space-y-2">
                <label htmlFor={`${base}-frametext`} className="flex justify-between text-sm leading-none font-medium select-none">
                  {t.frameText}
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {design.frame.text.length}/{MAX_FRAME_TEXT}
                  </span>
                </label>
                <Input
                  id={`${base}-frametext`}
                  value={design.frame.text}
                  maxLength={MAX_FRAME_TEXT}
                  placeholder={t.frameTextPlaceholder}
                  autoComplete="off"
                  onChange={(event) => set({ frame: { ...design.frame!, text: event.target.value } })}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {hex("frame-color", t.frameColor, design.frame.color, (color) => set({ frame: { ...design.frame!, color } }), false)}
                {design.frame.style !== "box" &&
                  hex("frame-text-color", t.frameTextColor, design.frame.textColor, (textColor) => set({ frame: { ...design.frame!, textColor } }), false)}
              </div>
              {!frameOk && <ContrastWarning text={t.frameContrastLow} />}
            </>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}

export { QrDesignPanel };
