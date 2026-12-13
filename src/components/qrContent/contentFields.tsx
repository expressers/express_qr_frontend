import { useId, useState, type ReactNode } from "react";
import { AlertCircle, Eye, EyeOff, LocateFixed } from "lucide-react";

import { Button, Checkbox, Input, Spinner, Textarea } from "../ui";
import { Segmented } from "./segmented";
import { useLang } from "@/hooks";
import { cn } from "@/lib/utils";
import type { ContentDraft, ContentErrorKey, QrContentType } from "@/lib/qr/qrContent";

interface ContentFieldsProps {
  contentType: QrContentType;
  draft: ContentDraft;
  onChange: (draft: ContentDraft) => void;
  errors: Partial<Record<string, ContentErrorKey>>;
}

interface FieldProps {
  id: string;
  label: string;
  optional?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

/** Rótulo, controlo, ajuda e erro com os ids ligados (aria-describedby no controlo). */
function Field({ id, label, optional, error, hint, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={id} className="flex items-baseline gap-1.5 text-sm leading-none font-medium select-none">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">({optional})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

/** Campos do conteúdo para o tipo escolhido. Valores controlados; a validação é do chamador. */
function ContentFields({ contentType, draft, onChange, errors }: ContentFieldsProps) {
  const { translations } = useLang();
  const t = translations.components.QrContent;
  const f = t.fields;
  const base = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [locating, setLocating] = useState<"idle" | "busy" | "denied">("idle");

  const value = (name: string) => String(draft[name] ?? "");
  const set = (name: string, next: string | boolean) => onChange({ ...draft, [name]: next });
  const error = (name: string) => (errors[name] ? t.errors[errors[name]!] : undefined);

  /** Campo de texto de uma linha. */
  const text = (
    name: string,
    label: string,
    opts: { optional?: boolean; placeholder?: string; type?: string; inputMode?: "tel" | "email" | "url" | "decimal" | "text"; mono?: boolean; hint?: string; autoComplete?: string } = {},
  ) => {
    const id = `${base}-${name}`;
    const err = error(name);
    return (
      <Field key={name} id={id} label={label} optional={opts.optional ? f.optional : undefined} error={err} hint={opts.hint}>
        <Input
          id={id}
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          value={value(name)}
          placeholder={opts.placeholder}
          autoComplete={opts.autoComplete ?? "off"}
          spellCheck={opts.mono ? false : undefined}
          autoCapitalize={opts.mono ? "off" : undefined}
          aria-invalid={!!err}
          aria-describedby={describedBy(id, err, opts.hint)}
          className={cn(opts.mono && "font-mono")}
          onChange={(event) => set(name, event.target.value)}
        />
      </Field>
    );
  };

  const area = (name: string, label: string, opts: { optional?: boolean; placeholder?: string; rows?: number } = {}) => {
    const id = `${base}-${name}`;
    const err = error(name);
    return (
      <Field key={name} id={id} label={label} optional={opts.optional ? f.optional : undefined} error={err}>
        <Textarea
          id={id}
          value={value(name)}
          placeholder={opts.placeholder}
          rows={opts.rows ?? 3}
          className="min-h-20 resize-y"
          aria-invalid={!!err}
          aria-describedby={describedBy(id, err)}
          onChange={(event) => set(name, event.target.value)}
        />
      </Field>
    );
  };

  const phone = (name: string, label: string, optional = false) =>
    text(name, label, { optional, type: "tel", inputMode: "tel", placeholder: f.phonePlaceholder, mono: true, autoComplete: "tel" });

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocating("denied");
      return;
    }
    setLocating("busy");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating("idle");
        onChange({
          ...draft,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        });
      },
      () => setLocating("denied"),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  switch (contentType) {
    case "URL":
      return text("url", f.url, { type: "url", inputMode: "url", placeholder: f.urlPlaceholder, mono: true });

    case "TEXT":
      return area("text", f.text, { placeholder: f.textPlaceholder, rows: 4 });

    case "WHATSAPP":
    case "SMS":
      return (
        <div className="space-y-5">
          {phone("phone", f.phone)}
          {area("message", f.message, { optional: true, placeholder: f.messagePlaceholder })}
        </div>
      );

    case "PHONE":
      return phone("phone", f.phone);

    case "EMAIL":
      return (
        <div className="space-y-5">
          {text("to", f.to, { type: "email", inputMode: "email", mono: true, autoComplete: "email" })}
          {text("subject", f.subject, { optional: true })}
          {area("body", f.body, { optional: true })}
        </div>
      );

    case "WIFI": {
      const passwordId = `${base}-password`;
      const passwordError = error("password");
      const open = draft.encryption === "nopass";
      return (
        <div className="space-y-5">
          {text("ssid", f.ssid, { mono: true })}
          <div className="space-y-2">
            <span id={`${base}-encryption`} className="block text-sm leading-none font-medium select-none">
              {f.encryption}
            </span>
            <Segmented
              labelledBy={`${base}-encryption`}
              value={String(draft.encryption ?? "WPA") as "WPA" | "WEP" | "nopass"}
              onChange={(next) => set("encryption", next)}
              options={[
                { value: "WPA", label: f.encryptionWPA },
                { value: "WEP", label: f.encryptionWEP },
                { value: "nopass", label: f.encryptionNone },
              ]}
            />
          </div>
          {!open && (
            <Field id={passwordId} label={f.password} error={passwordError}>
              <div className="relative">
                <Input
                  id={passwordId}
                  type={showPassword ? "text" : "password"}
                  value={value("password")}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="off"
                  aria-invalid={!!passwordError}
                  aria-describedby={describedBy(passwordId, passwordError)}
                  className="pr-12 font-mono"
                  onChange={(event) => set("password", event.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={showPassword ? f.hidePassword : f.showPassword}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-1 size-9 -translate-y-1/2">
                  {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </Button>
              </div>
            </Field>
          )}
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium md:min-h-0">
            <Checkbox checked={draft.hidden === true} onCheckedChange={(checked) => set("hidden", checked === true)} />
            {f.hidden}
          </label>
        </div>
      );
    }

    case "VCARD":
      return (
        <div className="grid gap-5 sm:grid-cols-2">
          {text("firstName", f.firstName, { autoComplete: "given-name" })}
          {text("lastName", f.lastName, { optional: true, autoComplete: "family-name" })}
          {text("organization", f.organization, { optional: true, autoComplete: "organization" })}
          {text("jobTitle", f.jobTitle, { optional: true, autoComplete: "organization-title" })}
          {phone("mobile", f.mobile, true)}
          {phone("phone", f.workPhone, true)}
          {text("email", f.email, { optional: true, type: "email", inputMode: "email", mono: true, autoComplete: "email" })}
          {text("website", f.website, { optional: true, type: "url", inputMode: "url", mono: true, placeholder: f.urlPlaceholder })}
          <div className="sm:col-span-2">{text("address", f.address, { optional: true, autoComplete: "street-address" })}</div>
          <div className="sm:col-span-2">{area("note", f.note, { optional: true, rows: 2 })}</div>
        </div>
      );

    case "LOCATION":
      return (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {text("latitude", f.latitude, { inputMode: "decimal", mono: true, placeholder: "-8.838333" })}
            {text("longitude", f.longitude, { inputMode: "decimal", mono: true, placeholder: "13.234444" })}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button type="button" variant="outline" onClick={useMyLocation} disabled={locating === "busy"}>
              {locating === "busy" ? <Spinner /> : <LocateFixed aria-hidden />}
              {locating === "busy" ? f.locating : f.useMyLocation}
            </Button>
            <p className="text-sm text-muted-foreground" role={locating === "denied" ? "alert" : undefined}>
              {locating === "denied" ? f.locationDenied : f.coordsHint}
            </p>
          </div>
          {text("label", f.label, { optional: true })}
        </div>
      );

    case "EVENT":
      return (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">{text("title", f.eventTitle)}</div>
          {text("start", f.start, { type: "datetime-local" })}
          {text("end", f.end, { type: "datetime-local" })}
          <div className="sm:col-span-2">{text("location", f.location, { optional: true })}</div>
          <div className="sm:col-span-2">{area("description", f.description, { optional: true, rows: 2 })}</div>
        </div>
      );
  }
}

export { ContentFields };
