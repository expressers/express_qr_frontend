/**
 * Título e descrição de cada página pública. Usado no browser (document.title e meta) e na
 * borda da Vercel (middleware.ts), que os injeta no HTML para robôs que não correm
 * JavaScript: pré-visualizações do WhatsApp, Facebook, LinkedIn, X, Telegram, Slack.
 */
export const SITE_URL = "https://qr.expressers.ao";
export const SITE_NAME = "ExpressQR";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export interface PageMeta {
  title: string;
  description: string;
}

export const DEFAULT_META: PageMeta = {
  title: "ExpressQR | Gerador de códigos QR dinâmicos e personalizados",
  description:
    "Crie códigos QR grátis para links, Wi-Fi, WhatsApp, email e mais. Códigos QR dinâmicos editáveis, com cores, logótipo e estatísticas de leituras. Feito em Angola.",
};

export const PAGE_META: Record<string, PageMeta> = {
  "/": DEFAULT_META,
  "/subscriber": {
    title: "Planos e preços | ExpressQR",
    description:
      "Free, Pro e Premium: códigos QR dinâmicos, estatísticas completas e mapa de calor. Pague em kwanzas com Multicaixa Express, referência ou PayPay, ou com cartão.",
  },
  "/about": {
    title: "Sobre | ExpressQR",
    description: "O ExpressQR é um gerador de códigos QR da Expressers, feito em Angola para empresas, eventos e criadores.",
  },
  "/privacidade": {
    title: "Política de privacidade | ExpressQR",
    description: "Como o ExpressQR trata os seus dados pessoais, ao abrigo da Lei n.º 22/11 de Angola.",
  },
  "/privacy": {
    title: "Política de privacidade | ExpressQR",
    description: "Como o ExpressQR trata os seus dados pessoais, ao abrigo da Lei n.º 22/11 de Angola.",
  },
  "/termos": {
    title: "Termos de utilização | ExpressQR",
    description: "As condições de utilização do ExpressQR: contas, planos, pagamentos e uso aceitável.",
  },
  "/terms": {
    title: "Termos de utilização | ExpressQR",
    description: "As condições de utilização do ExpressQR: contas, planos, pagamentos e uso aceitável.",
  },
  "/auth/signin": { title: "Entrar | ExpressQR", description: DEFAULT_META.description },
  "/auth/signup": {
    title: "Criar conta grátis | ExpressQR",
    description: "Crie a sua conta grátis e comece a gerar códigos QR dinâmicos com estatísticas de leituras.",
  },
};

/** Páginas que os motores de busca devem indexar (sitemap e robots). */
export const INDEXABLE = ["/", "/subscriber", "/about", "/privacidade", "/termos"];

export function metaFor(pathname: string): PageMeta {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PAGE_META[clean] ?? DEFAULT_META;
}
