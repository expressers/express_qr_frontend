import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Nome acessível quando o rótulo é só visual (ícone, miniatura). */
  ariaLabel?: string;
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  labelledBy: string;
  disabled?: boolean;
  /** `tile` para opções com miniatura; `pill` para texto curto. */
  variant?: "pill" | "tile";
  className?: string;
}

/** Escolha única em segmentos (radiogroup com setas), no vocabulário dos outros seletores. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  labelledBy,
  disabled,
  variant = "pill",
  className,
}: SegmentedProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const step = keys[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-disabled={disabled || undefined}
      className={cn(
        variant === "pill"
          ? "inline-flex w-full flex-wrap gap-1 rounded-xl border bg-card p-1 sm:w-auto"
          : "grid grid-cols-3 gap-2 sm:grid-cols-4",
        className,
      )}>
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            disabled={disabled}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "transition-[background-color,color,border-color,box-shadow,transform] duration-(--dur-fast) ease-(--ease-out) active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
              variant === "pill"
                ? cn(
                    "h-9 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap sm:flex-none",
                    selected ? "bg-primary text-primary-foreground" : "text-muted-foreground [@media(hover:hover)]:hover:text-foreground",
                  )
                : cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border bg-card p-2 text-xs font-medium",
                    selected
                      ? "border-foreground text-foreground shadow-[inset_0_0_0_1px_var(--foreground)]"
                      : "border-input text-muted-foreground [@media(hover:hover)]:hover:border-foreground",
                  ),
            )}>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export { Segmented };
