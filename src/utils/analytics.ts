/**
 * Google Analytics 4, carregado só em produção (qr.expressers.ao) e só quando
 * VITE_GA_MEASUREMENT_ID está definido. Sem script inline: a CSP continua sem hashes novos.
 * As páginas vistas são enviadas à mão a cada mudança de rota (SPA).
 */
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID ?? "").trim();
const PRODUCTION_HOSTS = new Set(["qr.expressers.ao", "www.qr.expressers.ao"]);

let started = false;

function enabled(): boolean {
  if (!/^G-[A-Z0-9]+$/.test(MEASUREMENT_ID)) return false;
  if (typeof window === "undefined") return false;
  return PRODUCTION_HOSTS.has(window.location.hostname);
}

function startAnalytics(): void {
  if (started || !enabled()) return;
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // O gtag.js exige o objecto `arguments` original, não um array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

/** Página vista. Rotas com identificadores (ex.: /dashboard/qr/abc) vão sem o id. */
function trackPageView(pathname: string): void {
  if (!started || !window.gtag) return;
  const path = pathname.replace(/\/[0-9a-f-]{16,}(?=\/|$)/gi, "/:id");
  window.gtag("event", "page_view", {
    page_path: path,
    page_location: `${window.location.origin}${path}`,
    page_title: document.title,
  });
}

/** Evento de negócio (ex.: sign_up, begin_checkout). Nunca enviar dados pessoais. */
function trackEvent(name: string, params: Record<string, string | number | boolean> = {}): void {
  if (!started || !window.gtag) return;
  window.gtag("event", name, params);
}

export { startAnalytics, trackPageView, trackEvent };
