import { Skeleton } from "../ui/skeleton";
import { useAdminQuery, useLang } from "@/hooks";
import { adminService } from "@/service/api";

const kz = (value: number) => `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(value)} Kz`;
const num = (value: number) => new Intl.NumberFormat("pt-PT").format(value);

/** Números-chave da plataforma para o dono: utilizadores, pagantes, receita, QR e leituras. */
function OverviewTiles() {
  const { translations } = useLang();
  const t = translations.pages.Admin.overview;
  const { data, isLoading } = useAdminQuery(() => adminService.overview(), "overview");

  const tiles = data
    ? [
        { label: t.users, value: num(data.users.total), detail: t.newUsers.replace("{n}", num(data.users.newLast30Days)) },
        {
          label: t.paying,
          value: num((data.plans.effective.PRO ?? 0) + (data.plans.effective.PREMIUM ?? 0)),
          detail: t.payingDetail
            .replace("{pro}", num(data.plans.effective.PRO ?? 0))
            .replace("{premium}", num(data.plans.effective.PREMIUM ?? 0)),
        },
        { label: t.revenue, value: kz(data.revenue?.monthlyEstimate ?? 0), detail: t.revenueDetail },
        {
          label: t.qrCodes,
          value: num(data.qrCodes.total),
          detail: t.qrDetail
            .replace("{static}", num(data.qrCodes.byType.STATIC ?? 0))
            .replace("{dynamic}", num(data.qrCodes.byType.DYNAMIC ?? 0)),
        },
        { label: t.scans, value: num(data.scans.last7Days), detail: t.scansDetail.replace("{n}", num(data.scans.total)) },
      ]
    : [];

  return (
    <dl className="mb-8 grid grid-cols-2 overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5">
      {isLoading && !data
        ? Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2 border-b border-r p-4 last:border-r-0">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))
        : tiles.map((tile) => (
            <div key={tile.label} className="min-w-0 space-y-1 border-b border-r p-4 lg:border-b-0 [&:nth-child(5)]:border-r-0">
              <dt className="truncate text-xs text-muted-foreground">{tile.label}</dt>
              <dd className="font-mono text-xl font-semibold tracking-tight tabular-nums">{tile.value}</dd>
              <dd className="truncate text-xs text-muted-foreground">{tile.detail}</dd>
            </div>
          ))}
    </dl>
  );
}

export { OverviewTiles };
