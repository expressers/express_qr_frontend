import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button, Input, Label, Skeleton, Spinner, Textarea } from "../ui";
import { Segmented } from "@/components/qrContent/segmented";
import { useLang } from "@/hooks";
import {
  subscriptionsAdminService,
  type BankTransferSettings,
  type TransferRequest,
} from "@/service/api/subscriptionsAdminService";
import { formatPrice, formattedDate, getErrorMessage } from "@/utils";
import { Notice } from "@/components/notice";

const EMPTY: BankTransferSettings = { bankName: "", accountHolder: "", iban: "", proofEmail: "", whatsapp: "", extraNote: "" };

/** Coordenadas bancárias que seguem no email de instruções (só administradores). */
function BankSettingsForm() {
  const { translations } = useLang();
  const t = translations.pages.Admin.subscriptions;
  const [form, setForm] = useState<BankTransferSettings | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    subscriptionsAdminService
      .getSettings()
      .then((s) => setForm({ ...EMPTY, ...(s ?? {}) }))
      .catch(() => setForbidden(true));
  }, []);

  if (forbidden) return null;
  if (!form) return <Skeleton className="h-64 w-full rounded-xl" />;

  const set = (key: keyof BankTransferSettings) => (value: string) => setForm({ ...form, [key]: value });

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    try {
      setBusy(true);
      const saved = await subscriptionsAdminService.saveSettings({
        ...form,
        proofEmail: form.proofEmail?.trim() || null,
        whatsapp: form.whatsapp?.trim() || null,
        extraNote: form.extraNote?.trim() || null,
      });
      setForm({ ...EMPTY, ...saved });
      toast.success(t.settingsSaved);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveError));
    } finally {
      setBusy(false);
    }
  }

  const field = (key: keyof BankTransferSettings, label: string, props: Record<string, unknown> = {}) => (
    <div className="space-y-2">
      <Label htmlFor={`bank-${key}`}>{label}</Label>
      <Input id={`bank-${key}`} value={form[key] ?? ""} onChange={(e) => set(key)(e.target.value)} {...props} />
    </div>
  );

  return (
    <form onSubmit={save} className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2" aria-labelledby="bank-title">
      <div className="space-y-1 sm:col-span-2">
        <h3 id="bank-title" className="text-base font-semibold">
          {t.settingsTitle}
        </h3>
        <p className="text-sm text-muted-foreground">{t.settingsHint}</p>
      </div>
      {field("bankName", t.bankName, { required: true, maxLength: 80, autoComplete: "off" })}
      {field("accountHolder", t.accountHolder, { required: true, maxLength: 120, autoComplete: "off" })}
      {field("iban", t.iban, { required: true, maxLength: 50, autoComplete: "off", spellCheck: false, className: "font-mono" })}
      {field("proofEmail", t.proofEmail, { type: "email", maxLength: 254 })}
      {field("whatsapp", t.whatsapp, { type: "tel", maxLength: 24, placeholder: "+244 9XX XXX XXX" })}
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="bank-extraNote">{t.extraNote}</Label>
        <Textarea
          id="bank-extraNote"
          rows={2}
          maxLength={400}
          value={form.extraNote ?? ""}
          onChange={(e) => set("extraNote")(e.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={busy}>
          {busy && <Spinner />}
          {t.saveSettings}
        </Button>
      </div>
    </form>
  );
}

function SubscriptionsPanel() {
  const { translations } = useLang();
  const t = translations.pages.Admin.subscriptions;
  const statusLabels = translations.pages.Subscription.statusLabels as Record<string, string>;
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const [rows, setRows] = useState<TransferRequest[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(status = filter) {
    try {
      setError(null);
      setRows(await subscriptionsAdminService.list(status));
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => {
    void load(filter);
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(row: TransferRequest, action: "approve" | "reject") {
    const question = (action === "approve" ? t.confirmApprove : t.confirmReject)
      .replace("{email}", row.email)
      .replace("{reference}", row.reference);
    if (!window.confirm(question)) return;
    try {
      setBusyId(row.id);
      if (action === "approve") await subscriptionsAdminService.approve(row.id);
      else await subscriptionsAdminService.reject(row.id);
      toast.success(action === "approve" ? t.approved : t.rejected);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, translations.errors, t.saveError));
    } finally {
      setBusyId(null);
    }
  }

  const planName = (p: string) => (p === "PREMIUM" ? "Premium" : "Pro");

  return (
    <div className="space-y-8">
      <section aria-labelledby="requests-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="requests-title" className="text-lg font-semibold">
              {t.title}
            </h2>
            <p className="text-sm text-muted-foreground">{t.hint}</p>
          </div>
          <span id="requests-filter" className="sr-only">
            {t.filter}
          </span>
          <Segmented<"PENDING" | "ALL">
            labelledBy="requests-filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "PENDING", label: t.pending },
              { value: "ALL", label: t.all },
            ]}
            className="w-auto"
          />
        </div>

        {error ? (
          <Notice tone="error">
            {getErrorMessage(error, translations.errors, t.loadError)}
          </Notice>
        ) : !rows ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-input px-4 py-10 text-center text-sm text-muted-foreground">
            {filter === "PENDING" ? t.emptyPending : t.empty}
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">
                    {row.name ? `${row.name} · ` : ""}
                    <span className="break-all">{row.email}</span>
                  </p>
                  <p className="text-muted-foreground">
                    {planName(row.plan)} · {row.cycle === "annual" ? t.annual : t.monthly} ·{" "}
                    <span className="font-mono tabular-nums">{formatPrice(row.amount, row.currency === "USD" ? "USD" : "AOA")}</span> ·{" "}
                    <span className="font-mono">{row.reference}</span> · {formattedDate(row.createdAt)}
                  </p>
                </div>
                {row.status === "PENDING" ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" disabled={busyId !== null} onClick={() => void act(row, "approve")}>
                      {busyId === row.id ? <Spinner /> : <Check aria-hidden />}
                      {t.approve}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busyId !== null} onClick={() => void act(row, "reject")}>
                      <X aria-hidden />
                      {t.reject}
                    </Button>
                  </div>
                ) : (
                  <span className="rounded-full border px-2 py-0.5 text-xs">{statusLabels[row.status] ?? row.status}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <BankSettingsForm />
    </div>
  );
}

export { SubscriptionsPanel };
