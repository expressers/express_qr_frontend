import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button, Checkbox, Input, Label, Skeleton, Spinner } from "../ui";
import { useLang } from "@/hooks";
import {
  catalogService,
  type Catalog,
  type CatalogPlan,
  type CatalogPromotion,
  type EditablePlanName,
  type PlanChanges,
  type PromotionDraft,
} from "@/service/api/catalogService";
import { formatPrice, formattedDate, getErrorMessage } from "@/utils";
import { cn } from "@/lib/utils";
import { Notice } from "@/components/notice";

type FeatureKey = "customColors" | "customLogo" | "heatmap" | "projects" | "forms" | "prioritySupport";
const FEATURES: FeatureKey[] = ["customColors", "customLogo", "heatmap", "projects", "forms", "prioritySupport"];

/** Campo numérico com opção "ilimitado" (-1). */
function LimitField({
  id,
  label,
  value,
  onChange,
  unlimitedLabel,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  unlimitedLabel: string;
}) {
  const unlimited = value === -1;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-3">
        <Input
          id={id}
          type="number"
          min={0}
          inputMode="numeric"
          disabled={unlimited}
          value={unlimited ? "" : value}
          onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          className="w-28 tabular-nums"
        />
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={unlimited} onCheckedChange={(c) => onChange(c ? -1 : 0)} />
          {unlimitedLabel}
        </label>
      </div>
    </div>
  );
}

function PlanEditor({ plan, onSaved }: { plan: CatalogPlan; onSaved: (catalog: Catalog) => void }) {
  const { translations } = useLang();
  const t = translations.pages.Admin.catalog;
  const isFree = plan.name === "FREE";
  const initial = () => ({
    displayName: plan.displayName,
    priceAoa: plan.pricing?.prices?.AOA.monthly ?? 0,
    priceUsd: plan.pricing?.prices?.USD.monthly ?? 0,
    maxStatic: plan.maxQrCodes.STATIC,
    maxDynamic: plan.maxQrCodes.DYNAMIC,
    analyticsWindowDays: plan.analyticsWindowDays,
    maxMembers: plan.maxMembers ?? 1,
    analyticsFull: plan.features.analytics === "full",
    features: Object.fromEntries(FEATURES.map((k) => [k, Boolean(plan.features[k])])) as Record<FeatureKey, boolean>,
  });
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm(initial()), [plan]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(event: FormEvent) {
    event.preventDefault();
    const changes: PlanChanges = {
      displayName: form.displayName.trim(),
      maxStatic: form.maxStatic,
      maxDynamic: form.maxDynamic,
      analyticsWindowDays: form.analyticsWindowDays,
      ...(plan.name === "BUSINESS" ? { maxMembers: form.maxMembers } : {}),
      features: { ...form.features, analytics: form.analyticsFull ? "full" : "basic" },
    };
    if (!isFree) {
      changes.priceAoa = Math.round(form.priceAoa);
      changes.priceUsd = Math.round(form.priceUsd * 100) / 100;
    }
    try {
      setBusy(true);
      onSaved(await catalogService.updatePlan(plan.name as EditablePlanName, changes));
      toast.success(t.saved.replace("{plan}", form.displayName));
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveError));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    try {
      setBusy(true);
      onSaved(await catalogService.resetPlan(plan.name as EditablePlanName));
      toast.success(t.resetDone);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveError));
    } finally {
      setBusy(false);
    }
  }

  const id = (k: string) => `plan-${plan.name}-${k}`;

  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border bg-card p-5" aria-labelledby={id("title")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={id("title")} className="text-base font-semibold">
            {plan.displayName}
          </h3>
          <p className="text-xs text-muted-foreground">{plan.customized ? t.customized : t.defaultValues}</p>
        </div>
        {plan.customized && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void reset()}>
            <RotateCcw aria-hidden />
            {t.reset}
          </Button>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={id("name")}>{t.name}</Label>
        <Input
          id={id("name")}
          value={form.displayName}
          maxLength={40}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
        />
      </div>

      {!isFree && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor={id("aoa")}>{t.priceAoa}</Label>
            <Input
              id={id("aoa")}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={form.priceAoa}
              onChange={(e) => setForm({ ...form, priceAoa: Number(e.target.value) })}
              className="tabular-nums"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={id("usd")}>{t.priceUsd}</Label>
            <Input
              id={id("usd")}
              type="number"
              min={0.5}
              step={0.01}
              inputMode="decimal"
              value={form.priceUsd}
              onChange={(e) => setForm({ ...form, priceUsd: Number(e.target.value) })}
              className="tabular-nums"
            />
          </div>
          <p className="col-span-2 text-xs text-muted-foreground">
            {t.annualHint
              .replace("{aoa}", formatPrice(Math.round(form.priceAoa) * 10, "AOA"))
              .replace("{usd}", formatPrice(Math.round(form.priceUsd * 10 * 100) / 100, "USD"))}
          </p>
        </div>
      )}

      <LimitField
        id={id("static")}
        label={t.maxStatic}
        value={form.maxStatic}
        onChange={(v) => setForm({ ...form, maxStatic: v })}
        unlimitedLabel={t.unlimited}
      />
      <LimitField
        id={id("dynamic")}
        label={t.maxDynamic}
        value={form.maxDynamic}
        onChange={(v) => setForm({ ...form, maxDynamic: v })}
        unlimitedLabel={t.unlimited}
      />

      {plan.name === "BUSINESS" && (
        <LimitField
          id={id("members")}
          label={t.maxMembers}
          value={form.maxMembers}
          onChange={(v) => setForm({ ...form, maxMembers: v })}
          unlimitedLabel={t.unlimited}
        />
      )}

      <div className="space-y-2">
        <Label htmlFor={id("days")}>{t.historyDays}</Label>
        <Input
          id={id("days")}
          type="number"
          min={1}
          max={730}
          inputMode="numeric"
          value={form.analyticsWindowDays}
          onChange={(e) => setForm({ ...form, analyticsWindowDays: Number(e.target.value) })}
          className="w-28 tabular-nums"
        />
      </div>

      <fieldset className="space-y-2.5">
        <legend className="mb-1 text-sm font-medium">{t.features}</legend>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.analyticsFull}
            onCheckedChange={(c) => setForm({ ...form, analyticsFull: c === true })}
          />
          {t.featureLabels.analyticsFull}
        </label>
        {FEATURES.map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.features[key]}
              onCheckedChange={(c) => setForm({ ...form, features: { ...form.features, [key]: c === true } })}
            />
            {t.featureLabels[key]}
          </label>
        ))}
      </fieldset>

      <Button type="submit" className="w-full" disabled={busy}>
        {busy && <Spinner />}
        {t.save}
      </Button>
    </form>
  );
}

function PromotionForm({ onCreated }: { onCreated: () => void }) {
  const { translations } = useLang();
  const t = translations.pages.Admin.catalog;
  const [draft, setDraft] = useState<PromotionDraft>({ name: "", percentOff: 20, plans: ["PRO", "PREMIUM"], cycles: [] });
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      setBusy(true);
      await catalogService.createPromotion({
        ...draft,
        name: draft.name.trim(),
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      toast.success(t.promoCreated);
      setDraft({ name: "", percentOff: 20, plans: ["PRO", "PREMIUM"], cycles: [] });
      setStartsAt("");
      setEndsAt("");
      onCreated();
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2" aria-label={t.newPromo}>
      <h3 className="text-base font-semibold sm:col-span-2">{t.newPromo}</h3>
      <div className="space-y-2">
        <Label htmlFor="promo-name">{t.promoName}</Label>
        <Input
          id="promo-name"
          required
          minLength={2}
          maxLength={60}
          placeholder={t.promoNamePlaceholder}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="promo-pct">{t.percentOff}</Label>
        <Input
          id="promo-pct"
          type="number"
          min={1}
          max={90}
          required
          value={draft.percentOff}
          onChange={(e) => setDraft({ ...draft, percentOff: Number(e.target.value) })}
          className="w-28 tabular-nums"
        />
      </div>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{t.promoPlans}</legend>
        {(["PRO", "PREMIUM", "BUSINESS"] as const).map((p) => (
          <label key={p} className="flex items-center gap-2 text-sm">
            <Checkbox checked={draft.plans.includes(p)} onCheckedChange={() => setDraft({ ...draft, plans: toggle(draft.plans, p) })} />
            {p === "PRO" ? "Pro" : p === "PREMIUM" ? "Premium" : t.businessName}
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">{t.promoCycles}</legend>
        {(["monthly", "annual"] as const).map((c) => (
          <label key={c} className="flex items-center gap-2 text-sm">
            <Checkbox checked={draft.cycles.includes(c)} onCheckedChange={() => setDraft({ ...draft, cycles: toggle(draft.cycles, c) })} />
            {c === "monthly" ? t.monthly : t.annual}
          </label>
        ))}
        <p className="text-xs text-muted-foreground">{t.promoCyclesHint}</p>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="promo-start">{t.startsAt}</Label>
        <Input id="promo-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <p className="text-xs text-muted-foreground">{t.startsAtHint}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="promo-end">{t.endsAt}</Label>
        <Input id="promo-end" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        <p className="text-xs text-muted-foreground">{t.endsAtHint}</p>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={busy || draft.plans.length === 0}>
          {busy && <Spinner />}
          {t.createPromo}
        </Button>
      </div>
    </form>
  );
}

function promoState(p: CatalogPromotion, now = Date.now()): "active" | "scheduled" | "ended" | "paused" {
  if (!p.active) return "paused";
  if (new Date(p.startsAt).getTime() > now) return "scheduled";
  if (p.endsAt && new Date(p.endsAt).getTime() <= now) return "ended";
  return "active";
}

function CatalogPanel() {
  const { translations } = useLang();
  const t = translations.pages.Admin.catalog;
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    try {
      setError(null);
      setCatalog(await catalogService.get());
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function togglePromo(p: CatalogPromotion) {
    try {
      await catalogService.updatePromotion(p.id, { active: !p.active });
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, translations.errors, t.saveError));
    }
  }

  async function removePromo(p: CatalogPromotion) {
    if (!window.confirm(t.deleteConfirm.replace("{name}", p.name))) return;
    try {
      await catalogService.deletePromotion(p.id);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, translations.errors, t.saveError));
    }
  }

  if (error) {
    return (
      <Notice tone="error">
        {getErrorMessage(error, translations.errors, t.loadError)}
      </Notice>
    );
  }
  if (!catalog) return <Skeleton className="h-96 w-full rounded-xl" />;

  return (
    <div className="space-y-10">
      <section aria-labelledby="catalog-plans" className="space-y-4">
        <div className="space-y-1">
          <h2 id="catalog-plans" className="text-lg font-semibold">
            {t.plansTitle}
          </h2>
          <p className="text-sm text-muted-foreground">{t.plansHint}</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {catalog.plans.map((plan) => (
            <PlanEditor key={plan.name} plan={plan} onSaved={setCatalog} />
          ))}
        </div>
      </section>

      <section aria-labelledby="catalog-promos" className="space-y-4">
        <div className="space-y-1">
          <h2 id="catalog-promos" className="text-lg font-semibold">
            {t.promosTitle}
          </h2>
          <p className="text-sm text-muted-foreground">{t.promosHint}</p>
        </div>

        {catalog.promotions.length > 0 ? (
          <ul className="divide-y rounded-xl border bg-card">
            {catalog.promotions.map((p) => {
              const state = promoState(p);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium">
                      {p.name} · <span className="tabular-nums">−{p.percentOff}%</span>
                    </p>
                    <p className="text-muted-foreground">
                      {p.plans.map((x) => (x === "PRO" ? "Pro" : "Premium")).join(", ")} ·{" "}
                      {p.cycles.length === 0 ? t.allCycles : p.cycles.map((c) => (c === "monthly" ? t.monthly : t.annual)).join(", ")} ·{" "}
                      {formattedDate(p.startsAt)}
                      {p.endsAt ? ` → ${formattedDate(p.endsAt)}` : ` → ${t.noEnd}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs",
                        state === "active" && "border-chart-2 bg-chart-2/15",
                      )}>
                      {t.promoStates[state]}
                    </span>
                    <Button variant="secondary" size="sm" onClick={() => void togglePromo(p)}>
                      {p.active ? t.pause : t.resume}
                    </Button>
                    <Button variant="ghost" size="sm" aria-label={t.delete} onClick={() => void removePromo(p)}>
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t.noPromos}</p>
        )}

        <PromotionForm onCreated={() => void load()} />
      </section>
    </div>
  );
}

export { CatalogPanel };
