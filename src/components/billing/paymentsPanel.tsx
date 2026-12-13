import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components";
import { useLang } from "@/hooks";
import { plansManagementService, type PlanPayment } from "@/service/api";
import { formatPrice, formattedDate } from "@/utils";

const PENDING_PAYMENT_KEY = "expressqr.pendingPayment";
const POLL_MS = 4000;
const POLL_LIMIT_MS = 15 * 60 * 1000;
const OPEN = new Set(["PENDING", "PROCESSING"]);

/**
 * Estado do pagamento acabado de iniciar (sondagem até ficar resolvido) e histórico de
 * pagamentos. O plano só muda no servidor, quando a kursiPay confirma o pagamento.
 */
function PaymentsPanel({ onPaid }: { onPaid: () => void }) {
  const { translations } = useLang();
  const t = translations.pages.Subscription;
  const labels = t.statusLabels as Record<string, string>;
  const [params, setParams] = useSearchParams();
  const [current, setCurrent] = useState<PlanPayment | null>(null);
  const [payments, setPayments] = useState<PlanPayment[]>([]);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  const trackedId = (() => {
    const fromUrl = params.get("payment");
    if (fromUrl) return fromUrl;
    try {
      return sessionStorage.getItem(PENDING_PAYMENT_KEY);
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    plansManagementService
      .listPayments()
      .then(setPayments)
      .catch(() => setPayments([]));
  }, [current?.status]);

  useEffect(() => {
    if (!trackedId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();

    const finish = () => {
      try {
        sessionStorage.removeItem(PENDING_PAYMENT_KEY);
      } catch {
        // ignorado
      }
    };

    const tick = async () => {
      try {
        const payment = await plansManagementService.getPayment(trackedId);
        if (stopped) return;
        setCurrent(payment);
        if (!OPEN.has(payment.status)) {
          finish();
          if (payment.status === "PAID") onPaidRef.current();
          return;
        }
      } catch {
        // Falha pontual de rede: tenta outra vez no próximo ciclo.
      }
      if (!stopped && Date.now() - started < POLL_LIMIT_MS) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [trackedId]);

  function dismiss() {
    setCurrent(null);
    if (params.has("payment")) {
      params.delete("payment");
      setParams(params, { replace: true });
    }
  }

  const planLabel = (p: PlanPayment) => (p.plan === "PREMIUM" ? "Premium" : "Pro");
  const cycleLabel = (p: PlanPayment) => (p.cycle === "annual" ? t.cycleAnnual : t.cycleMonthly);

  return (
    <>
      {current && (
        <section
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-xl border bg-card p-5 text-sm sm:p-6">
          {OPEN.has(current.status) ? (
            <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : current.status === "PAID" ? (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-chart-2" aria-hidden />
          ) : (
            <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-semibold">
              {OPEN.has(current.status)
                ? t.paymentPending
                : current.status === "PAID"
                  ? t.paymentPaid.replace("{plan}", planLabel(current))
                  : t.paymentFailed.replace("{status}", labels[current.status] ?? current.status)}
            </p>
            {OPEN.has(current.status) && <p className="text-muted-foreground">{t.paymentPendingHint}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              {OPEN.has(current.status) && current.checkoutUrl && (
                <Button size="sm" asChild>
                  <a href={current.checkoutUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    {t.continuePayment}
                  </a>
                </Button>
              )}
              {!OPEN.has(current.status) && (
                <Button size="sm" variant="secondary" onClick={dismiss}>
                  OK
                </Button>
              )}
            </div>
          </div>
        </section>
      )}

      {payments.length > 0 && (
        <section aria-labelledby="payments-title" className="rounded-xl border bg-card p-5 sm:p-6">
          <h2 id="payments-title" className="mb-4 text-sm font-semibold">
            {t.paymentsTitle}
          </h2>
          <ul className="divide-y">
            {payments.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium">
                    {planLabel(p)} · {cycleLabel(p)}
                  </p>
                  <p className="text-muted-foreground tabular-nums">{formattedDate(p.paidAt ?? p.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums">{formatPrice(p.amount, p.currency)}</span>
                  <span className="rounded-full border px-2 py-0.5 text-xs">{labels[p.status] ?? p.status}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export { PaymentsPanel };
