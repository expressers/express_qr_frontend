import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Check, Info, Minus } from "lucide-react";
import { Button, Skeleton, Spinner } from "@/components";
import { useLang, usePlanManagement, useUserAccount } from "@/hooks";
import {
  authService,
  plansManagementService,
  type BillingCycle,
  type Plan,
  type PlanCurrency,
} from "@/service/api";
import { Segmented } from "@/components/qrContent/segmented";
import { cn } from "@/lib/utils";
import { buildUpgradeMailto, formatPrice, formattedDate, getErrorMessage } from "@/utils";
import { Notice } from "@/components/notice";

type Feature = { label: string; included: boolean };

const CURRENCY_KEY = "expressqr.currency";
export const PENDING_PAYMENT_KEY = "expressqr.pendingPayment";

function readStoredCurrency(): PlanCurrency | null {
  try {
    const v = localStorage.getItem(CURRENCY_KEY);
    return v === "USD" || v === "AOA" ? v : null;
  } catch {
    return null;
  }
}

/** 1000 → "1.000" em português, "1,000" em inglês. */
function groupThousands(n: number, separator = ".") {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Lista de características de um plano, derivada só dos dados da API. */
function planFeatures(plan: Plan, t: Record<string, string>): Feature[] {
  const { STATIC, DYNAMIC } = plan.maxQrCodes;
  return [
    {
      label:
        STATIC === -1
          ? t.unlimitedStatic
          : (STATIC === 1 ? t.staticLimitOne : t.staticLimit).replace("{n}", groupThousands(STATIC, t.thousandsSeparator)),
      included: true,
    },
    {
      label:
        DYNAMIC === -1
          ? t.unlimitedDynamic
          : (DYNAMIC === 1 ? t.dynamicLimitOne : t.dynamicLimit).replace("{n}", groupThousands(DYNAMIC, t.thousandsSeparator)),
      included: true,
    },
    {
      label: plan.features.analytics === "full" ? t.analyticsFull : t.analyticsBasic,
      included: true,
    },
    { label: t.windowDays.replace("{n}", String(plan.analyticsWindowDays)), included: true },
    // Plano Empresa: pessoas na mesma conta.
    ...(plan.maxMembers && plan.maxMembers !== 1
      ? [{ label: plan.maxMembers === -1 ? t.membersUnlimited : t.members.replace("{n}", String(plan.maxMembers)), included: true }]
      : []),
    { label: t.customColors, included: Boolean(plan.features.customColors) },
    { label: t.heatmap, included: Boolean(plan.features.heatmap) },
    { label: t.projects, included: Boolean(plan.features.projects) },
    { label: t.forms, included: Boolean(plan.features.forms) },
  ];
}

/** Preço de tabela e preço final do plano na moeda e ciclo escolhidos. */
function planPrice(plan: Plan, currency: PlanCurrency, cycle: BillingCycle) {
  const base =
    plan.pricing?.prices?.[currency]?.[cycle] ??
    (currency === "AOA" && plan.pricing ? plan.pricing[cycle] : null);
  const final = plan.finalPrices?.[currency]?.[cycle] ?? base;
  const promo =
    plan.promotion && (plan.promotion.cycles.length === 0 || plan.promotion.cycles.includes(cycle))
      ? plan.promotion
      : null;
  const monthlyFinal = plan.finalPrices?.[currency]?.monthly ?? plan.pricing?.prices?.[currency]?.monthly ?? null;
  return { base, final, promo: promo && final !== null && base !== null && final < base ? promo : null, monthlyFinal };
}

function Subscriber() {
  const { translations } = useLang();
  const t = translations.pages.Subscriber;
  const { data: plans, catalog, isLoading, error } = usePlanManagement();
  const { state } = useUserAccount();
  const isAuthenticated = authService.isAuthenticated();
  const navigate = useNavigate();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [currency, setCurrency] = useState<PlanCurrency>(() => readStoredCurrency() ?? "AOA");
  const [pickedCurrency, setPickedCurrency] = useState(() => readStoredCurrency() !== null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  // Sem escolha guardada, segue a moeda sugerida pelo país do visitante.
  useEffect(() => {
    if (!pickedCurrency && !isLoading) setCurrency(catalog.suggestedCurrency);
  }, [catalog.suggestedCurrency, isLoading, pickedCurrency]);

  function chooseCurrency(value: PlanCurrency) {
    setCurrency(value);
    setPickedCurrency(true);
    try {
      localStorage.setItem(CURRENCY_KEY, value);
    } catch {
      // Sem armazenamento: a escolha vale só nesta visita.
    }
  }

  async function subscribe(plan: Plan) {
    if (plan.name !== "PRO" && plan.name !== "PREMIUM" && plan.name !== "BUSINESS") return;
    // Transferência: só regista o pedido; as instruções seguem por email.
    if (!catalog.onlinePayments) {
      try {
        setBusyPlan(plan.name);
        await plansManagementService.startCheckout({ plan: plan.name, cycle, currency: "AOA" });
        toast.success(t.requestSent);
      } catch (err) {
        toast.error(getErrorMessage(err, translations.errors, t.checkoutError));
      } finally {
        setBusyPlan(null);
      }
      return;
    }
    // A janela abre já no clique (senão o browser bloqueia-a); o endereço chega a seguir.
    const tab = window.open("", "_blank");
    try {
      setBusyPlan(plan.name);
      const { paymentId, checkoutUrl } = await plansManagementService.startCheckout({
        plan: plan.name,
        cycle,
        currency,
      });
      if (!checkoutUrl) throw new Error("checkout");
      try {
        sessionStorage.setItem(PENDING_PAYMENT_KEY, paymentId);
      } catch {
        // ignorado
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = checkoutUrl;
        navigate(`/dashboard/subscription?payment=${encodeURIComponent(paymentId)}`);
      } else {
        window.location.assign(checkoutUrl);
      }
    } catch (err) {
      tab?.close();
      toast.error(getErrorMessage(err, translations.errors, t.checkoutError));
    } finally {
      setBusyPlan(null);
    }
  }

  const savings = catalog.annualSavingsPercent;

  return (
    <React.Fragment>
      <div className="min-h-dvh w-full">
        <div className="mx-auto max-w-7xl space-y-10 px-4 pb-24 pt-28 md:pt-36">
          <header className="max-w-2xl space-y-3">
            <h1 className="text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.03em] text-balance md:text-5xl">
              {t.title}
            </h1>
            <p className="text-base text-muted-foreground text-pretty">{t.description}</p>
          </header>

          <div className="flex flex-wrap items-center gap-3">
            <span id="billing-cycle" className="sr-only">
              {t.billingLabel}
            </span>
            <Segmented<BillingCycle>
              labelledBy="billing-cycle"
              value={cycle}
              onChange={setCycle}
              options={[
                { value: "monthly", label: t.monthly },
                {
                  value: "annual",
                  label: (
                    <span className="inline-flex items-center gap-2">
                      {t.annual}
                      {savings > 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums",
                            cycle === "annual"
                              ? "bg-primary-foreground/15 text-primary-foreground"
                              : "bg-chart-2/15 text-foreground",
                          )}>
                          −{savings}%
                        </span>
                      )}
                    </span>
                  ),
                  ariaLabel: savings > 0 ? `${t.annual} (${t.save.replace("{n}", String(savings))})` : t.annual,
                },
              ]}
              className="w-auto"
            />
            <span id="billing-currency" className="sr-only">
              {t.currencyLabel}
            </span>
            <Segmented<PlanCurrency>
              labelledBy="billing-currency"
              value={currency}
              onChange={chooseCurrency}
              options={[
                { value: "AOA", label: "Kz", ariaLabel: t.currencyAoa },
                { value: "USD", label: "US$", ariaLabel: t.currencyUsd },
              ]}
              className="w-auto"
            />
          </div>

          {!catalog.onlinePayments && !catalog.transferPayments && !isLoading && (
            <div
              role="note"
              className="flex max-w-3xl items-start gap-3 rounded-xl border border-input bg-card p-4 text-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                <span className="font-semibold">{t.manualTitle}. </span>
                <span className="text-muted-foreground">{t.manualNotice}</span>
              </p>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-[26rem] rounded-2xl" />
              ))}
            </div>
          ) : error ? (
            <Notice tone="error">
              {getErrorMessage(error, translations.errors, t.loadError)}
            </Notice>
          ) : (
            <>
              <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
                {plans.map((plan) => {
                  const isFree = plan.name === "FREE";
                  const recommended = plan.name === "PRO";
                  const { base, final, promo, monthlyFinal } = planPrice(plan, currency, cycle);
                  const priceLabel = final ? formatPrice(final, currency) : null;
                  const muted = recommended ? "text-primary-foreground/70" : "text-muted-foreground";
                  const upgradeHref = buildUpgradeMailto({
                    planName: plan.displayName,
                    accountEmail: state.user_email,
                    subject: t.mailSubject,
                    body: t.mailBody,
                    billing: priceLabel ? `${cycle === "annual" ? t.annual : t.monthly}, ${priceLabel}` : undefined,
                  });

                  return (
                    <section
                      key={plan.name}
                      aria-labelledby={`plan-${plan.name}`}
                      className={cn(
                        "flex flex-col gap-6 rounded-2xl border p-6",
                        recommended
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card text-card-foreground",
                      )}>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <h2 id={`plan-${plan.name}`} className="text-lg font-semibold">
                            {plan.displayName}
                          </h2>
                          <div className="flex items-center gap-2">
                            {promo && (
                              <span className="rounded-full bg-chart-2 px-2.5 py-0.5 text-xs font-semibold text-black">
                                −{promo.percentOff}%
                              </span>
                            )}
                            {recommended && (
                              <span className="rounded-full border border-primary-foreground/40 px-2.5 py-0.5 text-xs font-medium">
                                {t.recommended}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          {promo && base !== null && (
                            <p className={cn("font-mono text-sm tabular-nums line-through", muted)}>
                              <span className="sr-only">{t.oldPrice} </span>
                              {formatPrice(base, currency)}
                            </p>
                          )}
                          <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
                            {isFree ? t.free : (priceLabel ?? t.priceOnRequest)}
                            {!isFree && priceLabel && (
                              <span className={cn("ml-1 font-sans text-sm font-normal", muted)}>
                                {cycle === "annual" ? t.perYear : t.perMonth}
                              </span>
                            )}
                          </p>
                          {!isFree && final !== null && cycle === "annual" && monthlyFinal !== null && (
                            <p className={cn("text-xs", muted)}>
                              {t.annualSaving
                                .replace("{monthly}", formatPrice(Math.round((final / 12) * 100) / 100, currency))
                                .replace("{saved}", formatPrice(Math.max(0, Math.round((monthlyFinal * 12 - final) * 100) / 100), currency))}
                            </p>
                          )}
                          {promo && (
                            <p className={cn("text-xs", muted)}>
                              {promo.name}
                              {promo.endsAt && ` · ${t.promoUntil.replace("{date}", formattedDate(promo.endsAt))}`}
                            </p>
                          )}
                        </div>
                      </div>

                      {isFree ? (
                        <Button size="lg" variant="outline" className="w-full" asChild>
                          <Link to={isAuthenticated ? "/dashboard" : "/auth/signup"}>
                            {isAuthenticated ? t.goToDashboard : t.startFree}
                          </Link>
                        </Button>
                      ) : catalog.onlinePayments || (catalog.transferPayments && currency === "AOA") ? (
                        isAuthenticated ? (
                          <Button
                            size="lg"
                            disabled={busyPlan !== null}
                            onClick={() => void subscribe(plan)}
                            className={cn(
                              "w-full",
                              recommended && "bg-primary-foreground text-primary hover:bg-primary-foreground/90",
                            )}>
                            {busyPlan === plan.name && <Spinner />}
                            {t.subscribe.replace("{plan}", plan.displayName)}
                          </Button>
                        ) : (
                          <Button
                            size="lg"
                            className={cn(
                              "w-full",
                              recommended && "bg-primary-foreground text-primary hover:bg-primary-foreground/90",
                            )}
                            asChild>
                            <Link to={plan.name === "BUSINESS" ? "/auth/signup?type=business" : "/auth/signup"}>
                              {plan.name === "BUSINESS" ? t.signupBusiness : t.signupToSubscribe}
                            </Link>
                          </Button>
                        )
                      ) : (
                        <Button
                          size="lg"
                          className={cn(
                            "w-full",
                            recommended && "bg-primary-foreground text-primary hover:bg-primary-foreground/90",
                          )}
                          asChild>
                          <a href={upgradeHref}>{t.cta}</a>
                        </Button>
                      )}

                      <ul
                        className={cn(
                          "space-y-3 border-t pt-6 text-sm",
                          recommended ? "border-primary-foreground/20" : "border-border",
                        )}>
                        {planFeatures(plan, t).map((feature) => (
                          <li
                            key={feature.label}
                            className={cn(
                              "flex items-start gap-3",
                              !feature.included &&
                                (recommended ? "text-primary-foreground/60" : "text-muted-foreground"),
                            )}>
                            {feature.included ? (
                              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
                            ) : (
                              <Minus className="mt-0.5 size-4 shrink-0" aria-hidden />
                            )}
                            <span>
                              {feature.label}
                              {!feature.included && <span className="sr-only"> ({t.notIncluded})</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
              {catalog.onlinePayments && (
                <p className="text-sm text-muted-foreground">
                  {currency === "USD" ? t.methodsUsd : t.methodsAoa}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </React.Fragment>
  );
}

export { Subscriber };
