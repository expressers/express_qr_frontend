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

export const config = {
  matcher: "/r/:slug",
  runtime: "edge",
};

const SLUG = /^[A-Za-z0-9_-]{4,32}$/;

/**
 * IP do visitante. Enquanto o domínio passa pelo proxy da Cloudflare, a Vercel só vê o IP da
 * Cloudflare; o original vem em cf-connecting-ip, que a Cloudflare reescreve sempre.
 */
const visitorIp = (request: Request): string =>
  request.headers.get("cf-connecting-ip")?.trim() || ipAddress(request) || "";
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
