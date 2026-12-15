import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Check, CircleAlert, Copy, Download, ExternalLink, Plus, QrCode, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
  Label,
  QrCodeGenerated,
  Skeleton,
  Spinner,
  Switch,
  Textarea,
} from "@/components";
import { FolderSelect } from "@/components/folders";
import { Notice } from "@/components/notice";
import { getImageUrl } from "@/config";
import { useGetMeplan, useLang, useQrPermissions } from "@/hooks";
import { CHOICE_TYPES, formService, newFieldId, type FormChanges, type FormField, type FormItem } from "@/service/api";
import { getErrorMessage } from "@/utils";
import { cn } from "@/lib/utils";
import { QuestionCard } from "./questionCard";
import { ResponsesPanel } from "./responsesPanel";

type Tab = "questions" | "responses" | "settings";
type SaveState = "idle" | "saving" | "saved" | "error";

/** Antes de guardar: sem opções vazias, e uma pergunta de escolha tem sempre pelo menos uma opção. */
function clean(fields: FormField[], optionLabel: string): FormField[] {
  return fields.map((field) => {
    if (!CHOICE_TYPES.includes(field.type)) return field;
    const options = Array.from(new Set((field.options ?? []).map((o) => o.trim()).filter(Boolean)));
    return { ...field, options: options.length ? options : [optionLabel.replace("{n}", "1")] };
  });
}

/** Editor de um formulário: perguntas (guarda sozinho), respostas e definições, com o código QR sempre à vista. */
function FormEditor() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { translations } = useLang();
  const t = translations.pages.Forms;
  const permissionsFor = useQrPermissions();
  const { data: myPlan } = useGetMeplan();

  const [form, setForm] = useState<FormItem | null>(null);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<FormField[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [settings, setSettings] = useState({ confirmationMessage: "", redirectUrl: "" });

  const tab = (searchParams.get("tab") as Tab | null) ?? "questions";
  const setTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams);
    if (next === "questions") params.delete("tab");
    else params.set("tab", next);
    setSearchParams(params, { replace: true });
  };

  // Alterações por guardar (título, descrição e perguntas): guardadas 800 ms depois da última.
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ title, description, fields });
  latest.current = { title, description, fields };

  useEffect(() => {
    let alive = true;
    formService.get(id).then(
      (loaded) => {
        if (!alive) return;
        setForm(loaded);
        setTitle(loaded.title);
        setDescription(loaded.description ?? "");
        setFields(loaded.fields);
        setSettings({ confirmationMessage: loaded.settings.confirmationMessage ?? "", redirectUrl: loaded.settings.redirectUrl ?? "" });
      },
      () => alive && setMissing(true),
    );
    return () => {
      alive = false;
    };
  }, [id]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    setSave("saving");
    const { title: tt, description: dd, fields: ff } = latest.current;
    try {
      const saved = await formService.update(id, {
        title: tt.trim() || t.untitled,
        description: dd.trim() || null,
        fields: clean(ff, t.option),
      });
      setForm((prev) => (prev ? { ...prev, ...saved } : saved));
      setSave("saved");
    } catch (error) {
      dirty.current = true;
      setSave("error");
      toast.error(getErrorMessage(error, translations.errors, t.saveFailed));
    }
  }, [id, t, translations.errors]);

  const touch = useCallback(() => {
    dirty.current = true;
    setSave("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  }, [flush]);

  // Ao sair da página guarda o que faltar; ao fechar o separador com alterações, avisa.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  /** Definições: guardadas logo (interruptores, pasta) ou ao sair do campo (textos). */
  async function patch(changes: FormChanges, key: string) {
    setBusy(key);
    try {
      const saved = await formService.update(id, changes);
      setForm((prev) => (prev ? { ...prev, ...saved } : saved));
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveFailed));
      return false;
    } finally {
      setBusy(null);
    }
  }

  if (missing) {
    return (
      <div className="mx-auto max-w-xl space-y-4 pt-8 text-center">
        <p className="font-medium">{t.notFound}</p>
        <Button asChild variant="outline">
          <Link to="/dashboard/forms">
            <ArrowLeft aria-hidden />
            {t.back}
          </Link>
        </Button>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-10 w-80" />
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  const allowed = Boolean(myPlan?.plan.features.forms);
  const ownsIt = permissionsFor({ createdById: form.createdById, ownerId: form.ownerId }).canModify;
  const editable = allowed && ownsIt;

  // ── Perguntas ────────────────────────────────────────────────────────────
  const update = (next: FormField[]) => {
    setFields(next);
    touch();
  };
  const newQuestion = (): FormField => ({ id: newFieldId(), type: "SINGLE_CHOICE", label: "", required: false, options: [t.option.replace("{n}", "1")] });
  const addAfter = (index: number) => {
    const field = newQuestion();
    const next = [...fields];
    next.splice(index + 1, 0, field);
    update(next);
    setActive(field.id);
  };

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(form!.url);
      toast.success(t.copied);
    } catch {
      toast.error(form!.url);
    }
  }

  async function createQr() {
    setBusy("qr");
    try {
      setForm(await formService.createQr(id));
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveFailed));
    } finally {
      setBusy(null);
    }
  }

  async function deleteForm() {
    setBusy("delete");
    try {
      await formService.remove(id);
      dirty.current = false;
      toast.success(t.deleted);
      navigate("/dashboard/forms");
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveFailed));
      setBusy(null);
    }
  }

  const saveLabel = save === "saving" ? t.saving : save === "error" ? t.saveFailed : t.saved;
  const qrImage = form.qrCode?.imageUrl ? getImageUrl(form.qrCode.imageUrl) : null;

  return (
    <div className="mx-auto max-w-6xl">
      {form.qrCode && qrImage && (
        <QrCodeGenerated id={form.qrCode.id} slug={form.qrCode.slug} isOpen={downloadOpen} setIsOpen={setDownloadOpen} qrcode={qrImage} />
      )}

      <div className="mb-6 space-y-3">
        <Link to="/dashboard/forms" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          {t.back}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight">{title.trim() || t.untitled}</h1>
          {editable && (
            <span
              role="status"
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                save === "error" ? "text-destructive" : "text-muted-foreground",
              )}>
              {save === "saving" ? <Spinner className="size-3" /> : save === "error" ? <CircleAlert className="size-3.5" aria-hidden /> : <Check className="size-3.5" aria-hidden />}
              {saveLabel}
            </span>
          )}
        </div>
        <div className="flex gap-1 border-b" role="tablist" aria-label={form.title}>
          {(["questions", "responses", "settings"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                void flush();
                setTab(key);
              }}
              className={cn(
                "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                tab === key ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}>
              {t.tabs[key]}
              {key === "responses" && (
                <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs tabular-nums">{form.responseCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {!allowed ? (
        <Notice
          tone="warning"
          className="mb-6"
          title={t.downgradedTitle}
          action={
            <Button asChild size="sm">
              <Link to="/dashboard/subscription">{t.seePlans}</Link>
            </Button>
          }>
          {t.downgradedBody}
        </Notice>
      ) : (
        !ownsIt && (
          <Notice tone="info" className="mb-6">
            {t.notYours}
          </Notice>
        )
      )}

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-10">
        <div className="min-w-0">
          {tab === "questions" && (
            <div className="space-y-3">
              <section className="relative rounded-xl border bg-card p-5 before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:rounded-t-xl before:bg-brand">
                <Label htmlFor="form-title" className="sr-only">
                  {t.formTitlePlaceholder}
                </Label>
                <Input
                  id="form-title"
                  value={title}
                  disabled={!editable}
                  maxLength={200}
                  placeholder={t.formTitlePlaceholder}
                  autoComplete="off"
                  className="h-14 border-transparent px-2 text-2xl font-semibold shadow-none hover:border-input focus-visible:border-input md:text-2xl"
                  onChange={(event) => {
                    setTitle(event.target.value);
                    touch();
                  }}
                />
                <Label htmlFor="form-description" className="sr-only">
                  {t.formDescriptionPlaceholder}
                </Label>
                <Textarea
                  id="form-description"
                  value={description}
                  disabled={!editable}
                  maxLength={2000}
                  rows={2}
                  placeholder={t.formDescriptionPlaceholder}
                  className="mt-1 min-h-12 resize-y border-transparent px-2 shadow-none hover:border-input focus-visible:border-input"
                  onChange={(event) => {
                    setDescription(event.target.value);
                    touch();
                  }}
                />
              </section>

              {fields.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t.noQuestions}</p>}

              {fields.map((field, index) => (
                <QuestionCard
                  key={field.id}
                  field={field}
                  index={index}
                  total={fields.length}
                  active={active === field.id}
                  editable={editable}
                  onActivate={() => setActive(field.id)}
                  onChange={(next) => update(fields.map((f) => (f.id === field.id ? next : f)))}
                  onDuplicate={() => {
                    const copy = { ...field, id: newFieldId(), options: field.options ? [...field.options] : undefined };
                    const next = [...fields];
                    next.splice(index + 1, 0, copy);
                    update(next);
                    setActive(copy.id);
                  }}
                  onDelete={() => {
                    const next = fields.filter((f) => f.id !== field.id);
                    update(next);
                    setActive(next[Math.max(0, index - 1)]?.id ?? null);
                  }}
                  onMove={(direction) => {
                    const next = [...fields];
                    const [moved] = next.splice(index, 1);
                    next.splice(index + direction, 0, moved!);
                    update(next);
                  }}
                  onAddBelow={() => addAfter(index)}
                />
              ))}

              {editable && fields.length < 60 && (
                <button
                  type="button"
                  onClick={() => addAfter(fields.length - 1)}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  <Plus className="size-4" aria-hidden />
                  {t.addQuestion}
                </button>
              )}
            </div>
          )}

          {tab === "responses" && (
            <ResponsesPanel form={form} editable={editable} onCountChange={(count) => setForm({ ...form, responseCount: count })} />
          )}

          {tab === "settings" && (
            <div className="space-y-6">
              <fieldset disabled={!editable} className="space-y-6 rounded-xl border bg-card p-5 disabled:opacity-70">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="set-accepting">{t.acceptingLabel}</Label>
                    <p className="text-sm text-muted-foreground">{t.acceptingHint}</p>
                  </div>
                  <Switch
                    id="set-accepting"
                    checked={form.isAccepting}
                    disabled={!editable || busy === "accepting"}
                    onCheckedChange={(isAccepting) => void patch({ isAccepting }, "accepting")}
                  />
                </div>
                <div className="flex items-start justify-between gap-4 border-t pt-6">
                  <div className="space-y-1">
                    <Label htmlFor="set-notify">{t.notifyLabel}</Label>
                    <p className="text-sm text-muted-foreground">{t.notifyHint}</p>
                  </div>
                  <Switch
                    id="set-notify"
                    checked={Boolean(form.settings.notifyOwner)}
                    disabled={!editable || busy === "notify"}
                    onCheckedChange={(notifyOwner) => void patch({ settings: { notifyOwner } }, "notify")}
                  />
                </div>
                <div className="space-y-2 border-t pt-6">
                  <Label htmlFor="set-confirmation">{t.confirmationLabel}</Label>
                  <Textarea
                    id="set-confirmation"
                    value={settings.confirmationMessage}
                    maxLength={1000}
                    rows={2}
                    placeholder={t.confirmationPlaceholder}
                    onChange={(event) => setSettings({ ...settings, confirmationMessage: event.target.value })}
                    onBlur={() =>
                      settings.confirmationMessage !== (form.settings.confirmationMessage ?? "") &&
                      void patch({ settings: { confirmationMessage: settings.confirmationMessage } }, "confirmation")
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-redirect">{t.redirectLabel}</Label>
                  <Input
                    id="set-redirect"
                    type="url"
                    inputMode="url"
                    value={settings.redirectUrl}
                    maxLength={2048}
                    placeholder={t.redirectPlaceholder}
                    onChange={(event) => setSettings({ ...settings, redirectUrl: event.target.value })}
                    onBlur={() => {
                      const value = settings.redirectUrl.trim();
                      if (value === (form.settings.redirectUrl ?? "")) return;
                      void patch({ settings: { redirectUrl: value || null } }, "redirect");
                    }}
                  />
                  <p className="text-xs text-muted-foreground">{t.redirectHint}</p>
                </div>
                <div className="border-t pt-6">
                  <FolderSelect value={form.folderId} onChange={(folderId) => void patch({ folderId }, "folder")} />
                </div>
              </fieldset>

              {editable && (
                <section className="flex flex-col gap-4 rounded-xl border border-destructive/30 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold">{t.dangerTitle}</h2>
                    <p className="text-sm text-muted-foreground">{t.dangerBody}</p>
                  </div>
                  <Button variant="destructive" onClick={() => setConfirmDelete(true)} className="shrink-0">
                    <Trash2 aria-hidden />
                    {t.deleteForm}
                  </Button>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Código QR e partilha: sempre à vista no computador; Guardar fica logo por baixo. */}
        <aside className="w-full space-y-4 xl:sticky xl:top-24">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-sm font-semibold">{t.qrTitle}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.qrHint}</p>
            {qrImage ? (
              <div className="mt-4 grid place-items-center rounded-lg border bg-white p-4">
                <img src={qrImage} alt={t.qrTitle} className="aspect-square w-full max-w-56" />
              </div>
            ) : (
              <div className="mt-4 space-y-3 rounded-lg border border-dashed p-4 text-center">
                <QrCode className="mx-auto size-6 text-muted-foreground" aria-hidden />
                <p className="text-xs text-muted-foreground">{t.qrMissing}</p>
                {editable && (
                  <Button size="sm" onClick={createQr} disabled={busy === "qr"}>
                    {busy === "qr" && <Spinner />}
                    {t.qrCreate}
                  </Button>
                )}
              </div>
            )}
            <p className="mt-4 truncate rounded-md bg-muted px-3 py-2 font-mono text-xs" title={form.url}>
              {form.url.replace(/^https?:\/\//, "")}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 [&>*]:min-w-0">
              <Button variant="outline" size="sm" onClick={copyLink}>
                <Copy aria-hidden />
                {t.copyLink}
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={form.url} target="_blank" rel="noreferrer">
                  <ExternalLink aria-hidden />
                  <span className="truncate">{t.openShort}</span>
                </a>
              </Button>
              {qrImage && (
                <Button size="sm" className="col-span-2" onClick={() => setDownloadOpen(true)}>
                  <Download aria-hidden />
                  {t.qrDownload}
                </Button>
              )}
            </div>
          </div>
          {editable && tab === "questions" && (
            // Guarda já o que estiver pendente (o editor também guarda sozinho, logo a seguir).
            <Button
              size="lg"
              className="w-full"
              variant={save === "error" ? "destructive" : save === "saving" ? "default" : "outline"}
              disabled={save === "idle" || save === "saved"}
              onClick={() => void flush()}>
              {save === "error" ? <CircleAlert aria-hidden /> : <Check aria-hidden />}
              {save === "error" ? t.retry : save === "saving" ? t.saveNow : t.saved}
            </Button>
          )}
        </aside>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteConfirmTitle.replace("{name}", form.title)}</AlertDialogTitle>
            <AlertDialogDescription>{t.deleteConfirmBody.replace("{count}", String(form.responseCount))}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void deleteForm();
              }}>
              {busy === "delete" && <Spinner />}
              {t.deleteForm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { FormEditor };
