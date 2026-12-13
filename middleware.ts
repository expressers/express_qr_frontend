/**
 * Redireccionamento dos QR dinâmicos na borda da Vercel.
 *
 * Antes, /r/:slug descarregava a SPA inteira (HTML + JavaScript) só para depois perguntar o
 * destino à API e navegar. Aqui a borda pergunta à API e responde logo com 302: o telemóvel
 * faz um único pedido e não carrega a aplicação.
 *
 * O IP do visitante segue para a API num cabeçalho, autenticado pelo segredo partilhado
 * EDGE_REDIRECT_SECRET (a API ignora-o sem segredo). Se algo falhar — slug inexistente, API
 * lenta, segredo em falta — o pedido segue para a SPA, que mantém o comportamento antigo.
 */
import { ipAddress, next } from "@vercel/functions";
import { OG_IMAGE, SITE_URL, metaFor } from "./src/seo/meta";

export const config = {
  matcher: ["/r/:slug", "/subscriber", "/about", "/privacidade", "/termos", "/privacy", "/terms", "/auth/signup"],
  runtime: "edge",
};

/**
 * Robôs de pré-visualização e de pesquisa não correm JavaScript: para eles, as páginas
 * públicas recebem o index.html com o título e a descrição da própria página.
 */
const BOT =
  /whatsapp|facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|skypeuripreview|pinterest|googlebot|bingbot|duckduckbot|yandex|applebot|embedly|quora link preview|vkshare/i;

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function pageForBot(request: Request, pathname: string): Promise<Response> {
  const meta = metaFor(pathname);
  const res = await fetch(new URL("/index.html", request.url), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) return next();
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const url = escapeHtml(`${SITE_URL}${pathname}`);
  const html = (await res.text())
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${title}`)
    .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${title}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${description}`)
    .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${description}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${OG_IMAGE}`);
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

const SLUG = /^[A-Za-z0-9_-]{4,32}$/;

/**
 * IP do visitante, tal como a Vercel o vê. O domínio está em "DNS only" na Cloudflare, por
 * isso não se lê cf-connecting-ip: sem o proxy, qualquer cliente o podia forjar.
 */
const visitorIp = (request: Request): string => ipAddress(request) || "";
const TIMEOUT_MS = 4000;

const isHttpUrl = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

export default async function middleware(request: Request) {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/r/")) {
    if (request.method !== "GET" || !BOT.test(request.headers.get("user-agent") ?? "")) return next();
    try {
      return await pageForBot(request, pathname);
    } catch {
      return next();
    }
  }

  const api = process.env.VITE_API_URL;
  const secret = process.env.EDGE_REDIRECT_SECRET;
  const slug = new URL(request.url).pathname.split("/")[2] ?? "";
  if (!api || !secret || !SLUG.test(slug) || request.method !== "GET") return next();

  try {
    const response = await fetch(`${api.replace(/\/$/, "")}/r/${slug}`, {
      headers: {
        accept: "application/json",
        "x-edge-secret": secret,
        "x-edge-client-ip": visitorIp(request),
        "x-edge-user-agent": request.headers.get("user-agent") ?? "",
        "x-edge-referrer": request.headers.get("referer") ?? "",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return next();
    const { targetUrl } = (await response.json()) as { targetUrl?: unknown };
    if (!isHttpUrl(targetUrl)) return next();

    return new Response(null, {
      status: 302,
      headers: {
        Location: targetUrl,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return next();
  }
}
