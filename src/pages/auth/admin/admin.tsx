import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { AuditPanel, UsersPanel } from "@/components/admin";
import { OverviewTiles } from "@/components/admin/overviewTiles";
import { CatalogPanel } from "@/components/admin/catalogPanel";
import { SubscriptionsPanel } from "@/components/admin/subscriptionsPanel";
import { NAV_SECTIONS } from "@/components/sidebarAppPrivate/navSections";
import { useCanManagePlans, useLang } from "@/hooks";

type AdminSection = "overview" | "clients" | "team" | "subscriptions" | "plans" | "audit";

/** Cabeçalho comum das páginas de administração. */
function AdminPage({ section, children }: { section: AdminSection; children: ReactNode }) {
  const { translations } = useLang();
  const t = translations.pages.Admin;
  const page = t.pages[section];
  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.title}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{page.title}</h1>
        <p className="text-sm text-muted-foreground">{page.subtitle}</p>
      </header>
      {children}
    </div>
  );
}

/** Resumo: números gerais e atalhos para cada área (útil no telemóvel, sem painel lateral). */
function Admin() {
  const { translations } = useLang();
  const menu = translations.components.SidebarAppPrivate.menu;
  const pages = translations.pages.Admin.pages;
  const isAdmin = useCanManagePlans();
  const links = (NAV_SECTIONS.find((s) => s.key === "admin")?.items ?? [])
    .filter((item) => item.url !== "/dashboard/admin" && (!item.adminOnly || isAdmin));

  return (
    <AdminPage section="overview">
      <OverviewTiles />
      {/* minmax(0,1fr) e min-w-0: o texto cortado com "…" não pode alargar a coluna no telemóvel. */}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => {
          const key = item.url.split("/").pop() as Exclude<AdminSection, "overview">;
          return (
            <li key={item.url} className="min-w-0">
              <Link
                to={item.url}
                className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors duration-(--dur-fast) hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-background">
                  <item.icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{menu[item.key as keyof typeof menu]}</span>
                  <span className="block truncate text-xs text-muted-foreground">{pages[key].subtitle}</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground transition-transform duration-(--dur-fast) group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </AdminPage>
  );
}

function AdminClients() {
  return (
    <AdminPage section="clients">
      <UsersPanel audience="clients" />
    </AdminPage>
  );
}

function AdminTeam() {
  return (
    <AdminPage section="team">
      <UsersPanel key="team" audience="team" />
    </AdminPage>
  );
}

function AdminSubscriptions() {
  return (
    <AdminPage section="subscriptions">
      <SubscriptionsPanel />
    </AdminPage>
  );
}

function AdminPlans() {
  return (
    <AdminPage section="plans">
      <CatalogPanel />
    </AdminPage>
  );
}

function AdminAudit() {
  return (
    <AdminPage section="audit">
      <AuditPanel />
    </AdminPage>
  );
}

export { Admin, AdminClients, AdminTeam, AdminSubscriptions, AdminPlans, AdminAudit };
