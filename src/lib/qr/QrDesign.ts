/**
 * Design de um QR code: cores, formas, logótipo e moldura.
 *
 * Planos:
 * - formas (`dotStyle`, `eyeFrameStyle`, `eyeBallStyle`) e moldura: todos os planos;
 * - cores fora do preto sobre branco, gradiente e cor dos olhos: `customColors` (Pro/Premium);
 * - logótipo: `customLogo`.
 *
 * O contraste mínimo de 4,5:1 (WCAG 2.x, AA para texto) garante que o código continua
 * legível pelos leitores; cores invertidas (claro sobre escuro) são aceites se o contraste
 * chegar, mas alguns leitores antigos falham — a validação só trava o ilegível.
 */

export const DOT_STYLES = ['square', 'dots', 'rounded', 'classy'] as const;
export const EYE_FRAME_STYLES = ['square', 'rounded', 'circle'] as const;
export const EYE_BALL_STYLES = ['square', 'rounded', 'circle'] as const;
export const FRAME_STYLES = ['bottom', 'top', 'box'] as const;
export const GRADIENT_TYPES = ['linear', 'radial'] as const;

export type DotStyle = (typeof DOT_STYLES)[number];
export type EyeFrameStyle = (typeof EYE_FRAME_STYLES)[number];
export type EyeBallStyle = (typeof EYE_BALL_STYLES)[number];
export type FrameStyle = (typeof FRAME_STYLES)[number];
export type GradientType = (typeof GRADIENT_TYPES)[number];

// `type` (não `interface`): tem de ser atribuível ao JSON do Prisma (assinatura de índice).
export type QrGradient = {
  type: GradientType;
  /** Cor final; a inicial é `dark`. */
  to: string;
  /** Graus (só no linear). */
  rotation: number;
};

export type QrFrame = {
  style: FrameStyle;
  /** Chamada para a ação, ex.: "LEIA-ME". */
  text: string;
  /** Cor da moldura/faixa. */
  color: string;
  /** Cor do texto sobre a faixa. */
  textColor: string;
};

export type QrDesign = {
  dark: string;
  light: string;
  gradient?: QrGradient | null;
  /** Cor dos três olhos; ausente = mesma cor dos módulos. */
  eyeColor?: string | null;
  dotStyle?: DotStyle;
  eyeFrameStyle?: EyeFrameStyle;
  eyeBallStyle?: EyeBallStyle;
  /** Logótipo já normalizado pelo servidor: `data:image/png;base64,…` (≤ 256 px). */
  logo?: string | null;
  /** Fração do lado do QR ocupada pelo logótipo (0,15–0,3). */
  logoSize?: number;
  frame?: QrFrame | null;
};

export const MIN_QR_CONTRAST = 4.5;

export const DEFAULT_QR_DESIGN: QrDesign = { dark: '#000000', light: '#FFFFFF' };

export const DEFAULT_LOGO_SIZE = 0.22;
export const MIN_LOGO_SIZE = 0.15;
export const MAX_LOGO_SIZE = 0.3;
export const MAX_FRAME_TEXT = 24;

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const PNG_DATA_URI = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;

export const isHexColor = (value: unknown): value is string => typeof value === 'string' && HEX_COLOR.test(value);

const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

/** Luminância relativa de uma cor #RRGGBB (WCAG 2.x). */
export function relativeLuminance(hex: string): number {
  const channel = (offset: number) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Rácio de contraste WCAG entre duas cores #RRGGBB (1..21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Todas as cores que desenham módulos (dark, fim do gradiente, olhos) têm de contrastar
 * com o fundo; o texto da moldura tem de contrastar com a faixa.
 */
export const hasEnoughContrast = (design: Pick<QrDesign, 'dark' | 'light'> & Partial<QrDesign>): boolean => {
  const foreground = [design.dark, design.gradient?.to, design.eyeColor].filter(isHexColor);
  if (!foreground.every((color) => contrastRatio(color, design.light) >= MIN_QR_CONTRAST)) return false;
  if (design.frame) {
    // Na moldura "box" o texto fica sobre o fundo do QR, escrito na cor da moldura.
    const [text, background] = design.frame.style === 'box'
      ? [design.frame.color, design.light]
      : [design.frame.textColor, design.frame.color];
    if (contrastRatio(text, background) < MIN_QR_CONTRAST) return false;
  }
  return true;
};

/** O design usa cores fora do preto sobre branco (funcionalidade `customColors`). */
export function usesCustomColors(design: QrDesign | null | undefined): boolean {
  if (!design) return false;
  return (
    design.dark.toUpperCase() !== DEFAULT_QR_DESIGN.dark ||
    design.light.toUpperCase() !== DEFAULT_QR_DESIGN.light ||
    !!design.gradient ||
    (!!design.eyeColor && design.eyeColor.toUpperCase() !== design.dark.toUpperCase())
  );
}

/** O design tem logótipo (funcionalidade `customLogo`). */
export const usesLogo = (design: QrDesign | null | undefined): boolean => !!design?.logo;

/**
 * Lê `QrCode.design` (JSON) de forma defensiva. Aceita o formato antigo `{ dark, light }`.
 * Campos inválidos são descartados um a um; sem `dark`/`light` válidos conta como "sem design".
 */
export function parseStoredDesign(value: unknown): QrDesign | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (!isHexColor(raw.dark) || !isHexColor(raw.light)) return null;

  const design: QrDesign = { dark: raw.dark.toUpperCase(), light: raw.light.toUpperCase() };

  const gradient = raw.gradient as Record<string, unknown> | null | undefined;
  if (gradient && oneOf(GRADIENT_TYPES, gradient.type) && isHexColor(gradient.to)) {
    const rotation = Number(gradient.rotation);
    design.gradient = {
      type: gradient.type,
      to: gradient.to.toUpperCase(),
      rotation: Number.isFinite(rotation) ? rotation : 0,
    };
  }
  if (isHexColor(raw.eyeColor)) design.eyeColor = raw.eyeColor.toUpperCase();
  if (oneOf(DOT_STYLES, raw.dotStyle)) design.dotStyle = raw.dotStyle;
  if (oneOf(EYE_FRAME_STYLES, raw.eyeFrameStyle)) design.eyeFrameStyle = raw.eyeFrameStyle;
  if (oneOf(EYE_BALL_STYLES, raw.eyeBallStyle)) design.eyeBallStyle = raw.eyeBallStyle;
  if (typeof raw.logo === 'string' && PNG_DATA_URI.test(raw.logo)) {
    design.logo = raw.logo;
    const size = Number(raw.logoSize);
    design.logoSize = Number.isFinite(size) ? Math.min(MAX_LOGO_SIZE, Math.max(MIN_LOGO_SIZE, size)) : DEFAULT_LOGO_SIZE;
  }

  const frame = raw.frame as Record<string, unknown> | null | undefined;
  if (frame && oneOf(FRAME_STYLES, frame.style) && isHexColor(frame.color) && isHexColor(frame.textColor)) {
    design.frame = {
      style: frame.style,
      text: typeof frame.text === 'string' ? frame.text.slice(0, MAX_FRAME_TEXT) : '',
      color: frame.color.toUpperCase(),
      textColor: frame.textColor.toUpperCase(),
    };
  }
  return design;
}

/** Igualdade estrutural de dois designs (para saber se a imagem tem de ser regenerada). */
export function sameDesign(a: QrDesign | null, b: QrDesign | null): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}
