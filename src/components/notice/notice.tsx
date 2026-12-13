import type { ReactNode } from "react";
import { CircleCheck, Info, OctagonX, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NoticeTone = "error" | "warning" | "info" | "success";

const TONES: Record<NoticeTone, { icon: LucideIcon; className: string; role: "alert" | "status" }> = {
  // Erro: algo falhou ou foi recusado.
  error: {
    icon: OctagonX,
    role: "alert",
    className: "border-destructive/40 bg-destructive/8 text-destructive [&_[data-body]]:text-destructive/90",
  },
  // Aviso: o pedido é possível mas tem consequências, ou há um limite perto.
  warning: {
    icon: TriangleAlert,
    role: "alert",
    className: "border-warning/45 bg-warning/10 text-warning [&_[data-body]]:text-foreground/85",
  },
  // Informação neutra.
  info: {
    icon: Info,
    role: "status",
    className: "border-border bg-card text-foreground [&_[data-body]]:text-muted-foreground",
  },
  // Confirmação.
  success: {
    icon: CircleCheck,
    role: "status",
    className: "border-success/40 bg-success/10 text-success [&_[data-body]]:text-foreground/85",
  },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Aviso na interface com cor, ícone e texto conforme a gravidade (a cor nunca é o único sinal). */
function Notice({ tone = "info", title, children, action, className }: NoticeProps) {
  const { icon: Icon, className: toneClass, role } = TONES[tone];
  return (
    <div
      role={role}
      data-tone={tone}
      className={cn("flex items-start gap-3 rounded-xl border p-4 text-sm", toneClass, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold leading-snug">{title}</p>}
        {children && (
          <div data-body className="leading-relaxed">
            {children}
          </div>
        )}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

export { Notice, type NoticeTone };
