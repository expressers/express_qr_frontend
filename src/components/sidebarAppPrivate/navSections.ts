import {
  ChartColumnIncreasing,
  ClipboardList,
  CreditCard,
  FolderKanban,
  Building2,
  Gauge,
  LayoutDashboard,
  QrCode,
  ReceiptText,
  ScrollText,
  Settings,
  Tags,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string;
  url: string;
  icon: LucideIcon;
  /** Marca o item também nestas rotas (subpáginas). */
  match?: RegExp;
  /** Só ADMIN. */
  adminOnly?: boolean;
  /** Só contas empresa. */
  companyOnly?: boolean;
}

export interface NavSection {
  key: "main" | "account" | "admin";
  /** Só para STAFF/ADMIN. */
  staffOnly?: boolean;
  items: NavItem[];
}

/** Painel lateral por secções. As chaves `key` são as traduções em SidebarAppPrivate.menu. */
export const NAV_SECTIONS: NavSection[] = [
  {
    key: "main",
    items: [
      { key: "dashboard", url: "/dashboard", icon: LayoutDashboard },
      {
        key: "myQrcodes",
        url: "/dashboard/my-qrcodes",
        icon: QrCode,
        match: /^\/dashboard\/qrcode-(edit|generator)/,
      },
      { key: "forms", url: "/dashboard/forms", icon: ClipboardList, match: /^\/dashboard\/forms\// },
      { key: "projects", url: "/dashboard/projects", icon: FolderKanban, match: /^\/dashboard\/projects\// },
      { key: "reports", url: "/dashboard/statistic", icon: ChartColumnIncreasing },
    ],
  },
  {
    key: "account",
    items: [
      { key: "company", url: "/dashboard/company", icon: Building2, companyOnly: true },
      { key: "subscription", url: "/dashboard/subscription", icon: CreditCard },
      { key: "settings", url: "/dashboard/settings", icon: Settings, match: /^\/dashboard\/profile/ },
    ],
  },
  {
    key: "admin",
    staffOnly: true,
    items: [
      { key: "adminOverview", url: "/dashboard/admin", icon: Gauge },
      { key: "adminClients", url: "/dashboard/admin/clients", icon: UserRound },
      { key: "adminTeam", url: "/dashboard/admin/team", icon: UsersRound },
      { key: "adminSubscriptions", url: "/dashboard/admin/subscriptions", icon: ReceiptText },
      { key: "adminPlans", url: "/dashboard/admin/plans", icon: Tags, adminOnly: true },
      { key: "adminAudit", url: "/dashboard/admin/audit", icon: ScrollText },
    ],
  },
];

/** Rota exacta para o painel e o resumo de admin; prefixo para as restantes. */
export function isNavActive(item: NavItem, pathname: string): boolean {
  const exact = item.url === "/dashboard" || item.url === "/dashboard/admin";
  if (exact) return pathname === item.url || pathname === `${item.url}/`;
  return pathname.startsWith(item.url) || Boolean(item.match?.test(pathname));
}
