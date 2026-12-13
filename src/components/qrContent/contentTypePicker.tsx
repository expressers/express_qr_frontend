import { useRef, type KeyboardEvent } from "react";

import { useLang } from "@/hooks";
import { cn } from "@/lib/utils";
import { QR_CONTENT_TYPES, type QrContentType } from "@/lib/qr/qrContent";
import { CONTENT_TYPE_ICONS } from "./contentTypeIcons";

interface ContentTypePickerProps {
  value: QrContentType;
  onChange: (value: QrContentType) => void;
  /** Id do rótulo visível do grupo. */
  labelledBy: string;
  /** Tipos indisponíveis (ex.: sem URL num QR dinâmico já guardado). */
  disabled?: readonly QrContentType[];
}

/**
 * Grelha de tipos de conteúdo (radiogroup). Setas movem a seleção, como nos
 * radio buttons nativos; só o escolhido está na ordem do Tab.
 */
function ContentTypePicker({ value, onChange, labelledBy, disabled = [] }: ContentTypePickerProps) {
  const { translations } = useLang();
  const t = translations.components.QrContent.types;
  const refs = useRef<Partial<Record<QrContentType, HTMLButtonElement | null>>>({});
  const available = QR_CONTENT_TYPES.filter((type) => !disabled.includes(type));

  function onKeyDown(event: KeyboardEvent, type: QrContentType) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const step = keys[event.key];
    if (!step) return;
    event.preventDefault();
    const index = available.indexOf(type);
    const next = available[(index + step + available.length) % available.length];
    onChange(next);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {QR_CONTENT_TYPES.map((type) => {
        const Icon = CONTENT_TYPE_ICONS[type];
        const selected = value === type;
        const isDisabled = disabled.includes(type);
        return (
          <button
            key={type}
            ref={(el) => {
              refs.current[type] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-describedby={`${labelledBy}-${type}-hint`}
            disabled={isDisabled}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(type)}
            onKeyDown={(event) => onKeyDown(event, type)}
            className={cn(
              "group flex min-h-14 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left transition-[border-color,box-shadow,transform,opacity] duration-(--dur-fast) ease-(--ease-out) active:scale-[.97] sm:min-h-16 sm:flex-col sm:items-start sm:gap-2",
              selected
                ? "border-foreground shadow-[inset_0_0_0_1px_var(--foreground)]"
                : "border-input [@media(hover:hover)]:hover:border-foreground",
              isDisabled && "cursor-not-allowed border-dashed opacity-50 active:scale-100",
            )}>
            <Icon
              aria-hidden
              strokeWidth={1.75}
              className={cn(
                "size-5 shrink-0 transition-colors duration-(--dur-fast)",
                selected ? "text-foreground" : "text-muted-foreground",
              )}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{t[type].label}</span>
              <span id={`${labelledBy}-${type}-hint`} className="sr-only">
                {t[type].hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export { ContentTypePicker };
