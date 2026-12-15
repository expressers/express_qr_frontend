import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { CircleCheck, CircleSlash, FileQuestion, Star } from "lucide-react";

import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Spinner,
  Textarea,
} from "@/components";
import { useLang } from "@/hooks";
import { formService, isApiError, type FormAnswer, type FormField, type PublicForm } from "@/service/api";
import { cn } from "@/lib/utils";

type Answers = Record<string, FormAnswer | undefined>;

/** Pergunta vazia? (o servidor volta a validar tudo; isto só evita uma ida ao servidor). */
const isEmpty = (value: FormAnswer | undefined) =>
  value === undefined || (typeof value === "string" && value.trim() === "") || (Array.isArray(value) && value.length === 0);

/** Página pública de um formulário (/f/:slug): quem lê o código QR responde aqui, sem conta. */
function FormFill() {
  const { slug = "" } = useParams();
  const { translations } = useLang();
  const t = translations.pages.FormFill;
  const [form, setForm] = useState<PublicForm | null>(null);
  const [missing, setMissing] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [website, setWebsite] = useState("");

  useEffect(() => {
    formService.publicGet(slug).then(
      (loaded) => {
        setForm(loaded);
        document.title = `${loaded.title} | ExpressQR`;
      },
      () => setMissing(true),
    );
  }, [slug]);

  const set = (id: string, value: FormAnswer | undefined) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setFailed(null);
    const missingRequired: Record<string, string> = {};
    for (const field of form.fields) if (field.required && isEmpty(answers[field.id])) missingRequired[field.id] = t.required;
    if (Object.keys(missingRequired).length) {
      setErrors(missingRequired);
      document.getElementById(`field-${Object.keys(missingRequired)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    try {
      const payload = Object.fromEntries(Object.entries(answers).filter(([, v]) => !isEmpty(v))) as Record<string, FormAnswer>;
      await formService.publicSubmit(slug, payload, website);
      if (form.redirectUrl) {
        window.location.assign(form.redirectUrl);
        return;
      }
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const fields = isApiError(error) ? (error.details?.fields as Record<string, string[]> | undefined) : undefined;
      if (fields && Object.keys(fields).length) {
        setErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v[0] ?? t.fixErrors])));
        setFailed(t.fixErrors);
      } else {
        setFailed(isApiError(error) && error.code === "FORM_CLOSED" ? t.closedTitle : t.failed);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-dvh bg-muted/40 px-4 py-8 sm:py-12">
      <main className="mx-auto w-full max-w-2xl space-y-3">
        {missing ? (
          <Message icon={FileQuestion} title={t.notFoundTitle} body={t.notFoundBody} />
        ) : !form ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : !form.isAccepting ? (
          <Message icon={CircleSlash} title={form.title} body={`${t.closedTitle}. ${t.closedBody}`} />
        ) : done ? (
          <Message icon={CircleCheck} title={t.thanksTitle} body={form.confirmationMessage || t.thanksDefault}>
            <Button variant="outline" onClick={() => { setAnswers({}); setDone(false); }}>
              {t.another}
            </Button>
          </Message>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-3">
            <header className="relative overflow-hidden rounded-xl border bg-card p-6 before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:bg-brand">
              <h1 className="text-2xl font-semibold tracking-tight text-balance">{form.title}</h1>
              {form.description && <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{form.description}</p>}
              {form.fields.some((f) => f.required) && <p className="mt-4 text-xs text-destructive">{t.requiredNote}</p>}
            </header>

            {form.fields.map((field) => (
              <Question key={field.id} field={field} value={answers[field.id]} error={errors[field.id]} onChange={(v) => set(field.id, v)} />
            ))}

            {/* Campo-isco escondido: pessoas não o vêem; robôs costumam preenchê-lo. */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            {failed && (
              <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/8 p-3 text-sm text-destructive">
                {failed}
              </p>
            )}
            <div className="flex items-center justify-between gap-3 pt-2">
              <Button type="submit" size="lg" disabled={sending}>
                {sending && <Spinner />}
                {sending ? t.sending : t.submit}
              </Button>
            </div>
          </form>
        )}

        <p className="pt-6 text-center text-xs text-muted-foreground">
          {t.madeWith}{" "}
          <Link to="/" className="font-semibold text-foreground hover:underline">
            ExpressQR
          </Link>
        </p>
      </main>
    </div>
  );
}

function Message({ icon: Icon, title, body, children }: { icon: typeof CircleCheck; title: string; body: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-xl border bg-card p-8 text-center before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:bg-brand" role="status">
      <Icon className="mx-auto mb-4 size-8 text-brand" aria-hidden />
      <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm whitespace-pre-line text-muted-foreground">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}

function Question({ field, value, error, onChange }: { field: FormField; value: FormAnswer | undefined; error?: string; onChange: (v: FormAnswer | undefined) => void }) {
  const { translations } = useLang();
  const t = translations.pages.FormFill;
  const id = `field-${field.id}`;
  const describedBy = [field.description ? `${id}-desc` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const common = { id: `${id}-input`, "aria-invalid": Boolean(error), "aria-describedby": describedBy, "aria-required": field.required };
  const label = (
    <>
      {field.label || " "}
      {field.required && (
        <span className="ml-1 text-destructive" aria-hidden>
          *
        </span>
      )}
    </>
  );

  return (
    <section id={id} className={cn("rounded-xl border bg-card p-6 transition-colors", error && "border-destructive/60")}>
      {field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE" || field.type === "RATING" ? (
        <fieldset aria-describedby={describedBy}>
          <legend className="text-base font-medium">{label}</legend>
          {field.description && <p id={`${id}-desc`} className="mt-1 text-sm text-muted-foreground">{field.description}</p>}
          <div className="mt-4">
            {field.type === "RATING" ? (
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: field.max ?? 5 }, (_, i) => i + 1).map((n) => {
                  const on = typeof value === "number" && n <= value;
                  return (
                    <label key={n} className="cursor-pointer rounded-md p-1 has-focus-visible:outline-2 has-focus-visible:outline-ring">
                      <input type="radio" name={id} className="sr-only" checked={value === n} onChange={() => onChange(n)} />
                      <Star className={cn("size-8 transition-colors", on ? "fill-brand text-brand" : "text-muted-foreground")} aria-hidden />
                      <span className="sr-only">{t.ratingOf.replace("{n}", String(n)).replace("{max}", String(field.max ?? 5))}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1">
                {(field.options ?? []).map((option) => {
                  const multiple = field.type === "MULTIPLE_CHOICE";
                  const list = Array.isArray(value) ? value : [];
                  const checked = multiple ? list.includes(option) : value === option;
                  return (
                    <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted/60">
                      <input
                        type={multiple ? "checkbox" : "radio"}
                        name={id}
                        checked={checked}
                        className="size-4.5 accent-[var(--brand)]"
                        onChange={() =>
                          multiple ? onChange(checked ? list.filter((o) => o !== option) : [...list, option]) : onChange(option)
                        }
                      />
                      <span className="text-sm">{option}</span>
                    </label>
                  );
                })}
                {field.type === "SINGLE_CHOICE" && typeof value === "string" && !field.required && (
                  <button type="button" onClick={() => onChange(undefined)} className="mt-1 px-2 text-xs text-muted-foreground hover:text-foreground">
                    {t.clear}
                  </button>
                )}
              </div>
            )}
          </div>
        </fieldset>
      ) : (
        <>
          <label htmlFor={`${id}-input`} className="block text-base font-medium">
            {label}
          </label>
          {field.description && <p id={`${id}-desc`} className="mt-1 text-sm text-muted-foreground">{field.description}</p>}
          <div className="mt-4">
            {field.type === "PARAGRAPH" ? (
              <Textarea {...common} rows={4} maxLength={5000} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} />
            ) : field.type === "DROPDOWN" ? (
              <Select value={typeof value === "string" ? value : ""} onValueChange={(v) => onChange(v)}>
                <SelectTrigger {...common} className="w-full sm:w-80">
                  <SelectValue placeholder={t.choose} />
                </SelectTrigger>
                <SelectContent>
                  {(field.options ?? []).map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                {...common}
                className={cn(field.type === "DATE" || field.type === "NUMBER" ? "w-full sm:w-56" : "w-full")}
                type={field.type === "EMAIL" ? "email" : field.type === "PHONE" ? "tel" : field.type === "NUMBER" ? "number" : field.type === "DATE" ? "date" : "text"}
                inputMode={field.type === "NUMBER" ? "decimal" : field.type === "PHONE" ? "tel" : field.type === "EMAIL" ? "email" : undefined}
                autoComplete={field.type === "EMAIL" ? "email" : field.type === "PHONE" ? "tel" : "off"}
                maxLength={field.type === "SHORT_TEXT" ? 500 : 254}
                value={typeof value === "string" || typeof value === "number" ? String(value) : ""}
                onChange={(e) => onChange(e.target.value)}
              />
            )}
          </div>
        </>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

export { FormFill };
