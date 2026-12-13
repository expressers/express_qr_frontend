import { useEffect, useMemo } from "react";

import { cn } from "@/lib/utils";
import { renderQrSvg } from "@/lib/qr/qrRender";
import type { QrDesign } from "@/lib/qr/QrDesign";

interface LiveQrProps {
  content: string;
  design: QrDesign;
  alt: string;
  className?: string;
  /** Chamado quando o conteúdo não cabe num QR (ex.: texto demasiado longo). */
  onFailedChange?: (failed: boolean) => void;
}

/**
 * QR desenhado no browser enquanto o utilizador escreve, com o mesmo renderer
 * SVG do servidor: formas, gradiente, logótipo e moldura aparecem como no ficheiro final.
 */
function LiveQr({ content, design, alt, className, onFailedChange }: LiveQrProps) {
  const src = useMemo(() => {
    try {
      const { svg } = renderQrSvg(content, design, { size: 480 });
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch {
      return null;
    }
  }, [content, design]);

  useEffect(() => {
    onFailedChange?.(src === null);
  }, [src, onFailedChange]);

  if (!src) return <div aria-hidden className={cn("size-full", className)} />;
  return <img src={src} alt={alt} draggable={false} className={cn("size-full object-contain", className)} />;
}

export { LiveQr };
