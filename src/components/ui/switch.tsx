import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<ComponentProps<"button">, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** Interruptor acessível (role="switch"), com o mesmo aspecto do de Activo na edição do código QR. */
function Switch({ checked, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-[background-color,border-color,transform] duration-(--dur-base) ease-(--ease-out) focus-visible:outline-2 focus-visible:outline-ring active:scale-[.96] disabled:opacity-50",
        checked ? "border-primary bg-primary" : "border-input bg-muted",
        className,
      )}
      {...props}>
      <span
        aria-hidden
        className={cn(
          "absolute left-0.5 size-4.5 rounded-full transition-transform duration-(--dur-base) ease-(--ease-out)",
          checked ? "translate-x-5 bg-primary-foreground" : "translate-x-0 bg-muted-foreground",
        )}
      />
    </button>
  );
}

export { Switch };
