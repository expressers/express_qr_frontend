/**
 * Renderizador SVG dos QR codes do ExpressQR.
 *
 * Código puro (sem Node nem DOM): o MESMO ficheiro existe no frontend em
 * `express_qr_frontend/src/lib/qr/qrRender.ts` para a pré-visualização instantânea
 * (cópia no backend: `express_qr_backend/src/core/domain/services/qrRender.ts`).
 * Qualquer alteração aqui tem de ser copiada para lá (e vice-versa).
 *
 * Coordenadas em módulos: 1 unidade = 1 módulo da matriz. O SVG final escala para `size` px.
 */
import QRCode from 'qrcode';
import type { QrDesign } from './QrDesign.ts';

export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface RenderOptions {
  /** Largura do SVG em píxeis (a altura segue a proporção, maior com moldura). */
  size?: number;
  /** Zona de silêncio em módulos. */
  margin?: number;
  /** Nível de correção; com logótipo é sempre H. */
  errorCorrectionLevel?: ErrorCorrection;
}

export interface RenderedQr {
  svg: string;
  width: number;
  height: number;
}

const DEFAULT_SIZE = 256;
const DEFAULT_MARGIN = 2;
const DEFAULT_DESIGN: QrDesign = { dark: '#000000', light: '#FFFFFF' };
const FONT_FAMILY = "'DejaVu Sans', 'Inter', 'Helvetica Neue', Arial, sans-serif";

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/\.?0+$/, ''));

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Hash curto e estável (FNV-1a) para ids únicos de gradiente quando vários SVG estão na mesma página. */
function shortHash(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Retângulo com raio por canto (tl, tr, br, bl), como path. Raio 0 = canto reto. */
function roundedRectPath(x: number, y: number, w: number, h: number, tl: number, tr: number, br: number, bl: number): string {
  const arc = (r: number, ex: number, ey: number) => (r > 0 ? `A${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(ex)} ${fmt(ey)}` : `L${fmt(ex)} ${fmt(ey)}`);
  return [
    `M${fmt(x + tl)} ${fmt(y)}`,
    `H${fmt(x + w - tr)}`,
    arc(tr, x + w, y + tr),
    `V${fmt(y + h - br)}`,
    arc(br, x + w - br, y + h),
    `H${fmt(x + bl)}`,
    arc(bl, x, y + h - bl),
    `V${fmt(y + tl)}`,
    arc(tl, x + tl, y),
    'Z',
  ].join('');
}

const rr = (x: number, y: number, w: number, h: number, r: number) => roundedRectPath(x, y, w, h, r, r, r, r);

const circlePath = (cx: number, cy: number, r: number) =>
  `M${fmt(cx - r)} ${fmt(cy)}a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(2 * r)} 0a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-2 * r)} 0Z`;

/** Moldura de um olho (anel 7×7) — path com fill-rule evenodd. */
function eyeFramePath(x: number, y: number, style: QrDesign['eyeFrameStyle']): string {
  switch (style) {
    case 'circle':
      return circlePath(x + 3.5, y + 3.5, 3.5) + circlePath(x + 3.5, y + 3.5, 2.5);
    case 'rounded':
      return rr(x, y, 7, 7, 2.2) + rr(x + 1, y + 1, 5, 5, 1.4);
    default:
      return rr(x, y, 7, 7, 0) + rr(x + 1, y + 1, 5, 5, 0);
  }
}

/** Centro de um olho (3×3). */
function eyeBallPath(x: number, y: number, style: QrDesign['eyeBallStyle']): string {
  switch (style) {
    case 'circle':
      return circlePath(x + 1.5, y + 1.5, 1.5);
    case 'rounded':
      return rr(x, y, 3, 3, 0.9);
    default:
      return rr(x, y, 3, 3, 0);
  }
}

/** Gera o QR em SVG com o design pedido. Lança se o conteúdo não couber num QR code. */
export function renderQrSvg(text: string, design: QrDesign | null = null, options: RenderOptions = {}): RenderedQr {
  const d: QrDesign = { ...DEFAULT_DESIGN, ...(design ?? {}) };
  const hasLogo = !!d.logo;
  const ecl: ErrorCorrection = hasLogo ? 'H' : options.errorCorrectionLevel ?? 'M';
  const margin = options.margin ?? DEFAULT_MARGIN;
  const size = options.size ?? DEFAULT_SIZE;

  const qr = QRCode.create(text, { errorCorrectionLevel: ecl });
  const n = qr.modules.size;
  const isDarkRaw = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && qr.modules.get(r, c) === 1;

  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  // Área livre para o logótipo (centrada), com um módulo de folga à volta.
  const logoSide = hasLogo ? n * (d.logoSize ?? 0.22) : 0;
  const clearSide = hasLogo ? Math.ceil(logoSide) + 2 : 0;
  const clearStart = (n - clearSide) / 2;
  const inLogo = (r: number, c: number) =>
    hasLogo && r + 0.5 > clearStart && r + 0.5 < clearStart + clearSide && c + 0.5 > clearStart && c + 0.5 < clearStart + clearSide;

  const drawn = (r: number, c: number) => isDarkRaw(r, c) && !inFinder(r, c) && !inLogo(r, c);

  // ── Geometria da moldura ────────────────────────────────────────────
  const qrSpan = n + 2 * margin;
  const frame = d.frame && d.frame.text.trim() ? d.frame : null;
  const border = frame ? Math.max(1, Math.round(qrSpan * 0.03)) : 0;
  const barH = frame && frame.style !== 'box' ? Math.max(5, qrSpan * 0.2) : frame ? Math.max(4, qrSpan * 0.16) : 0;
  const width = qrSpan + 2 * border;
  const height = qrSpan + 2 * border + barH;
  const qrY = frame?.style === 'top' ? border + barH : border;
  const ox = border + margin;
  const oy = qrY + margin;

  // ── Módulos ─────────────────────────────────────────────────────────
  const dotStyle = d.dotStyle ?? 'square';
  const parts: string[] = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!drawn(r, c)) continue;
      const x = ox + c;
      const y = oy + r;
      if (dotStyle === 'dots') {
        parts.push(circlePath(x + 0.5, y + 0.5, 0.45));
        continue;
      }
      if (dotStyle === 'square') {
        parts.push(`M${x} ${y}h1v1h-1Z`);
        continue;
      }
      const top = drawn(r - 1, c);
      const bottom = drawn(r + 1, c);
      const left = drawn(r, c - 1);
      const right = drawn(r, c + 1);
      const R = 0.5;
      if (dotStyle === 'rounded') {
        parts.push(roundedRectPath(x, y, 1, 1,
          !top && !left ? R : 0, !top && !right ? R : 0, !bottom && !right ? R : 0, !bottom && !left ? R : 0));
      } else {
        // classy: só os cantos superior-esquerdo e inferior-direito arredondados
        parts.push(roundedRectPath(x, y, 1, 1, !top && !left ? R : 0, 0, !bottom && !right ? R : 0, 0));
      }
    }
  }

  // ── Olhos ───────────────────────────────────────────────────────────
  const eyes: Array<[number, number]> = [[0, 0], [n - 7, 0], [0, n - 7]];
  const eyeFrames = eyes.map(([c, r]) => eyeFramePath(ox + c, oy + r, d.eyeFrameStyle)).join('');
  const eyeBalls = eyes.map(([c, r]) => eyeBallPath(ox + c + 2, oy + r + 2, d.eyeBallStyle)).join('');

  // ── Cores e gradiente ───────────────────────────────────────────────
  const id = `qrg${shortHash(text + JSON.stringify({ ...d, logo: d.logo ? d.logo.length : 0 }))}`;
  let defs = '';
  let moduleFill = d.dark;
  if (d.gradient) {
    const x1 = ox;
    const x2 = ox + n;
    const cx = ox + n / 2;
    const cy = oy + n / 2;
    if (d.gradient.type === 'radial') {
      defs = `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(n * 0.7)}">`
        + `<stop offset="0" stop-color="${d.dark}"/><stop offset="1" stop-color="${d.gradient.to}"/></radialGradient>`;
    } else {
      defs = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${fmt(x1)}" y1="${fmt(cy)}" x2="${fmt(x2)}" y2="${fmt(cy)}" gradientTransform="rotate(${fmt(d.gradient.rotation)} ${fmt(cx)} ${fmt(cy)})">`
        + `<stop offset="0" stop-color="${d.dark}"/><stop offset="1" stop-color="${d.gradient.to}"/></linearGradient>`;
    }
    moduleFill = `url(#${id})`;
  }
  const eyeFill = d.eyeColor ?? moduleFill;

  // ── Montagem ────────────────────────────────────────────────────────
  const out: string[] = [];
  const pxW = size;
  const pxH = Math.round((size * height) / width);
  const crisp = dotStyle === 'square' && !frame && (d.eyeFrameStyle ?? 'square') === 'square' && (d.eyeBallStyle ?? 'square') === 'square';
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${pxW}" height="${pxH}" viewBox="0 0 ${fmt(width)} ${fmt(height)}"${crisp ? ' shape-rendering="crispEdges"' : ''}>`,
  );
  if (defs) out.push(`<defs>${defs}</defs>`);

  if (frame) {
    const radius = Math.min(3, border * 2.5);
    if (frame.style === 'box') {
      out.push(`<path fill="${frame.color}" fill-rule="evenodd" d="${rr(0, 0, width, height, radius)}${rr(border, border, width - 2 * border, height - 2 * border, Math.max(0, radius - border))}"/>`);
      out.push(`<path fill="${d.light}" d="${rr(border, border, width - 2 * border, height - 2 * border, Math.max(0, radius - border))}"/>`);
    } else {
      out.push(`<path fill="${frame.color}" d="${rr(0, 0, width, height, radius)}"/>`);
      out.push(`<path fill="${d.light}" d="${rr(border, qrY, qrSpan, qrSpan, Math.max(0.5, radius - border))}"/>`);
    }
  } else {
    out.push(`<rect width="${fmt(width)}" height="${fmt(height)}" fill="${d.light}"/>`);
  }

  if (parts.length) out.push(`<path fill="${moduleFill}" d="${parts.join('')}"/>`);
  out.push(`<path fill="${eyeFill}" fill-rule="evenodd" d="${eyeFrames}"/>`);
  out.push(`<path fill="${eyeFill}" d="${eyeBalls}"/>`);

  if (hasLogo && d.logo) {
    const lx = ox + (n - logoSide) / 2;
    const ly = oy + (n - logoSide) / 2;
    const pad = 0.6;
    out.push(`<path fill="${d.light}" d="${rr(lx - pad, ly - pad, logoSide + 2 * pad, logoSide + 2 * pad, 1)}"/>`);
    out.push(`<image x="${fmt(lx)}" y="${fmt(ly)}" width="${fmt(logoSide)}" height="${fmt(logoSide)}" preserveAspectRatio="xMidYMid meet" href="${d.logo}" xlink:href="${d.logo}"/>`);
  }

  if (frame) {
    const text = frame.text.trim();
    const barTop = frame.style === 'top' ? border : qrY + qrSpan;
    const barHeight = frame.style === 'top' ? barH : height - border - barTop;
    const maxFont = barHeight * 0.48;
    const fitFont = ((width - 2 * border) * 0.86) / (Math.max(1, text.length) * 0.68);
    const fontSize = Math.max(1.2, Math.min(maxFont, fitFont));
    const textY = barTop + barHeight / 2 + fontSize * 0.36;
    const textColor = frame.style === 'box' ? frame.color : frame.textColor;
    out.push(
      `<text x="${fmt(width / 2)}" y="${fmt(textY)}" fill="${textColor}" font-family="${FONT_FAMILY}" font-size="${fmt(fontSize)}" font-weight="700" letter-spacing="${fmt(fontSize * 0.06)}" text-anchor="middle">${escapeXml(text)}</text>`,
    );
  }

  out.push('</svg>');
  return { svg: out.join(''), width: pxW, height: pxH };
}
