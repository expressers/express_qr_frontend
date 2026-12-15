import { useState } from "react";
import { MoreHorizontal, Search as SearchIcon, Trash2, TriangleAlert } from "lucide-react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui";
import { Pager, RoleBadge, RowsSkeleton, UserStatusBadge } from "./adminShared";
import { PlanDialog } from "./planDialog";
import { StatusDialog, type StatusChange } from "./statusDialog";
import { DeleteUserDialog } from "./deleteUserDialog";
import { RoleDialog } from "./roleDialog";
import { useAdminQuery, useDebouncedValue, useFormatDate, useLang } from "@/hooks";
import { adminService, type AdminUser, type ManagedStatus } from "@/service/api";
import { getErrorMessage } from "@/utils";

const ALL = "ALL";
const ROLES = ["USER", "STAFF", "ADMIN"];
const STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING_VERIFICATION"];
const PLANS = ["FREE", "PRO", "PREMIUM", "BUSINESS"];
const MANAGED_STATUSES: ManagedStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const PAGE_SIZE = 20;

/** `clients`: contas de clientes (planos, QR, leituras). `team`: equipa interna (papéis). */
function UsersPanel({ audience = "clients" }: { audience?: "clients" | "team" }) {
  const team = audience === "team";
  const { translations } = useLang();
  const t = translations.pages.Admin;
  const formatDate = useFormatDate();
  const plans = t.plans as Record<string, string>;
  const statuses = t.statuses as Record<string, string>;

  const [search, setSearch] = useState("");
  const [roleFilter, setRole] = useState(ALL);
  const role = team ? (roleFilter === ALL ? "TEAM" : roleFilter) : "USER";
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);
  const [status, setStatus] = useState(ALL);
  const [plan, setPlan] = useState(ALL);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [page, setPage] = useState(1);
  const [planTarget, setPlanTarget] = useState<AdminUser | null>(null);
  const [statusChange, setStatusChange] = useState<StatusChange | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const query = {
    search: debouncedSearch || undefined,
    role,
    status: status === ALL ? undefined : status,
    plan: team || plan === ALL ? undefined : plan,
    page,
    limit: PAGE_SIZE,
  };
  const { data, error, isLoading, reload } = useAdminQuery(
    () => adminService.listUsers(query),
    JSON.stringify(query),
  );
  const users = data?.users ?? [];

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  function rowActions(user: AdminUser) {
    const isInternal = user.role !== "USER";
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t.users.actionsFor.replace("{email}", user.email)}>
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          {!isInternal && (
            <DropdownMenuItem onSelect={() => setPlanTarget(user)}>{t.users.changePlan}</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setRoleTarget(user)}>
            {isInternal ? t.users.changeRole : t.users.makeTeam}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            {t.users.changeStatus}
          </DropdownMenuLabel>
          {MANAGED_STATUSES.map((next) => (
            <DropdownMenuItem
              key={next}
              disabled={user.status === next}
              onSelect={() => setStatusChange({ user, status: next })}>
              {statuses[next]}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget(user)}>
            <Trash2 aria-hidden />
            {t.users.deleteUser}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const planLabel = (user: AdminUser) =>
    user.plan ? `${plans[user.plan] ?? user.plan}${user.isTrial ? ` (${t.users.trial})` : ""}` : "-";
  const endLabel = (user: AdminUser) => formatDate(user.planEndsAt) ?? t.common.noDate;
  const qrLabel = (user: AdminUser) =>
    t.users.qrValue.replace("{static}", String(user.counts.static)).replace("{dynamic}", String(user.counts.dynamic));
  const lastLogin = (user: AdminUser) =>
    user.lastLoginAt ? t.users.lastLogin.replace("{date}", formatDate(user.lastLoginAt) ?? "") : t.users.neverLogged;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-0 flex-1 basis-60">
          <label htmlFor="admin-user-search" className="sr-only">
            {t.users.searchLabel}
          </label>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="admin-user-search"
            type="search"
            value={search}
            onChange={(event) => resetPage(setSearch)(event.target.value)}
            placeholder={t.users.searchPlaceholder}
            autoComplete="off"
            className="pl-9"
          />
        </div>
        {team && (
          <FilterSelect
            label={t.users.roleFilter}
            allLabel={t.users.all}
            value={roleFilter}
            onChange={resetPage(setRole)}
            options={ROLES.filter((r) => r !== "USER").map((value) => [value, (t.roles as Record<string, string>)[value]])}
          />
        )}
        <FilterSelect
          label={t.users.statusFilter}
          allLabel={t.users.all}
          value={status}
          onChange={resetPage(setStatus)}
          options={STATUSES.map((value) => [value, statuses[value]])}
        />
        {!team && (
          <FilterSelect
            label={t.users.planFilter}
            allLabel={t.users.all}
            value={plan}
            onChange={resetPage(setPlan)}
            options={PLANS.map((value) => [value, plans[value]])}
          />
        )}
      </div>

      {error && !data ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive p-4 text-sm">
          <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
          <span className="font-medium text-destructive">
            {getErrorMessage(error, translations.errors, t.common.loadError)}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={reload}>
            {t.common.retry}
          </Button>
        </div>
      ) : isLoading && !data ? (
        <RowsSkeleton />
      ) : users.length === 0 ? (
        <p className="rounded-lg border border-dashed border-input px-4 py-10 text-center text-sm text-muted-foreground">
          {t.users.empty}
        </p>
      ) : (
        <div aria-busy={isLoading} className={isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="text-xs text-muted-foreground">
                  <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.user}</TableHead>
                  {team && <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.role}</TableHead>}
                  <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.status}</TableHead>
                  {!team && (
                    <>
                      <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.plan}</TableHead>
                      <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.ends}</TableHead>
                      <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.qr}</TableHead>
                      <TableHead scope="col" className="text-right font-medium text-muted-foreground">{t.users.columns.scans}</TableHead>
                    </>
                  )}
                  {team && <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.lastAccess}</TableHead>}
                  <TableHead scope="col" className="font-medium text-muted-foreground">{t.users.columns.joined}</TableHead>
                  <TableHead scope="col" className="w-12">
                    <span className="sr-only">{t.users.columns.actions}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} className="border-b">
                    <TableCell className="max-w-72">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar user={user} />
                        <div className="min-w-0">
                          <p className="truncate font-medium" title={user.email}>{user.email}</p>
                          <p className="truncate text-xs text-muted-foreground" title={lastLogin(user)}>
                            {user.name || lastLogin(user)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    {team && <TableCell><RoleBadge role={user.role} /></TableCell>}
                    <TableCell><UserStatusBadge status={user.status} /></TableCell>
                    {!team && (
                      <>
                        <TableCell>{planLabel(user)}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{endLabel(user)}</TableCell>
                        <TableCell className="tabular-nums whitespace-nowrap">{qrLabel(user)}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">{user.counts.scans30d}</TableCell>
                      </>
                    )}
                    {team && (
                      <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                        {user.lastLoginAt ? (formatDate(user.lastLoginAt) ?? "-") : t.users.neverLogged}
                      </TableCell>
                    )}
                    <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">{formatDate(user.createdAt) ?? "-"}</TableCell>
                    <TableCell className="text-right">{rowActions(user)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y rounded-lg border md:hidden">
            {users.map((user) => (
              <li key={user.id} className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0 space-y-2">
                  <div>
                    <p className="truncate text-sm font-medium">{user.email}</p>
                    {user.name && <p className="truncate text-xs text-muted-foreground">{user.name}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {team && <RoleBadge role={user.role} />}
                    <UserStatusBadge status={user.status} />
                  </div>
                  {team ? (
                    <p className="text-xs text-muted-foreground tabular-nums">{lastLogin(user)}</p>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {planLabel(user)} · {endLabel(user)}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {qrLabel(user)} · {user.counts.scans30d} {t.users.columns.scans.toLowerCase()}
                      </p>
                    </>
                  )}
                </div>
                {rowActions(user)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && users.length > 0 && (
        <Pager pagination={data.pagination} count={users.length} isLoading={isLoading} onPage={setPage} />
      )}

      <PlanDialog
        key={planTarget?.id ?? "plan-none"}
        user={planTarget}
        onClose={() => setPlanTarget(null)}
        onDone={reload}
      />
      <RoleDialog
        key={roleTarget?.id ?? "role-none"}
        user={roleTarget}
        onClose={() => setRoleTarget(null)}
        onDone={reload}
      />
      <StatusDialog change={statusChange} onClose={() => setStatusChange(null)} onDone={reload} />
      <DeleteUserDialog
        key={deleteTarget?.id ?? "delete-none"}
        user={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDone={reload}
      />
    </div>
  );
}

function UserAvatar({ user }: { user: AdminUser }) {
  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  return user.avatarUrl ? (
    <img src={user.avatarUrl} alt="" className="size-8 shrink-0 rounded-full object-cover ring-1 ring-border" loading="lazy" />
  ) : (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-[0.6875rem] font-semibold text-muted-foreground">
      {initials}
    </span>
  );
}

function FilterSelect({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: string[][];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue}>
              {optionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export { UsersPanel };
