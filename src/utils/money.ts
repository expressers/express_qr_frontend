import type { PlanCurrency } from "@/service/api";

/** 6000 → "6.000 Kz"; 7 → "US$ 7"; 5.6 → "US$ 5,60" (separadores como se escrevem em Angola). */
export function formatPrice(value: number, currency: PlanCurrency): string {
  if (currency === "USD") {
    const whole = Number.isInteger(value);
    const n = new Intl.NumberFormat("pt-PT", {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
    return `US$ ${n}`;
  }
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(value)} Kz`;
}
