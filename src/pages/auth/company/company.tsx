import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Building2, Crown, MailPlus, MoreHorizontal, ShieldCheck, UserRound, Users, X } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Label,
  Skeleton,
  Spinner,
} from "@/components";
import { Notice } from "@/components/notice";
import { useFormatDate, useLang, useOrganization } from "@/hooks";
import { organizationService, type OrgMember, type OrgRole } from "@/service/api";
import { getErrorMessage } from "@/utils";
import { cn } from "@/lib/utils";

const ROLE_ICON: Record<OrgRole, typeof Crown> = { OWNER: Crown, ADMIN: ShieldCheck, MEMBER: UserRound };

function RoleChip({ role, label }: { role: OrgRole; label: string }) {
  const Icon = ROLE_ICON[role];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-xs font-medium",
        role === "OWNER" ? "border-foreground text-foreground" : "border-input text-muted-foreground",
      )}>
      <Icon className="size-3" aria-hidden />
      {label}
    </span>
  );
}

/** Conta empresa: membros, papéis e convites. Sem empresa, permite criá-la. */
function Company() {
  const { translations } = useLang();
  const t = translations.pages.Company;
  const errors = translations.errors;
  const formatDate = useFormatDate();
  const navigate = useNavigate();
  const { data, organization, role, isLoading, refresh } = useOrganization();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "MEMBER">("MEMBER");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "remove" | "leave"; member?: OrgMember } | null>(null);

  const canManage = role === "OWNER" || role === "ADMIN";
  const seats = data?.seats;
  const seatsFull = seats ? seats.max !== -1 && seats.used >= seats.max : false;
  const needsPlan = seats ? seats.max === 1 : false;

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    try {
      setBusy(key);
      await action();
      toast.success(success);
      refresh();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, errors, t.error));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function createCompany(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return;
    await run("create", () => organizationService.create(name.trim()), t.created);
  }

  async function invite(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    const ok = await run("invite", () => organizationService.invite(email.trim(), inviteRole), t.inviteSent.replace("{email}", email.trim()));
    if (ok) setEmail("");
  }

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-4xl space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  // Conta pessoal: criar a empresa.
  if (!organization) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.createTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.createSubtitle}</p>
        </header>
        <form onSubmit={createCompany} className="space-y-4 rounded-xl border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="company-name">{t.name}</Label>
            <Input id="company-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} maxLength={80} autoComplete="organization" />
          </div>
          <Button type="submit" disabled={busy !== null || name.trim().length < 2}>
            {busy === "create" ? <Spinner /> : <Building2 aria-hidden />}
            {t.createButton}
          </Button>
        </form>
      </div>
    );
  }

  const members = data.members ?? [];
  const invites = data.invites ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.eyebrow}</p>
          <h1 className="truncate text-2xl font-semibold tracking-tight">{organization.name}</h1>
          <p className="text-sm text-muted-foreground">{t.subtitle}</p>
        </div>
        {role && <RoleChip role={role} label={t.roles[role]} />}
      </header>

      {seats && (
        <section aria-labelledby="seats" className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="seats" className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4" aria-hidden />
              {t.seatsTitle}
            </h2>
            <p className="font-mono text-sm tabular-nums">
              {seats.max === -1 ? t.seatsUnlimited.replace("{used}", String(seats.used)) : `${seats.used} / ${seats.max}`}
            </p>
          </div>
          {seats.max > 0 && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-foreground transition-[width] duration-(--dur-slow) ease-(--ease-out)" style={{ width: `${Math.min(100, (seats.used / seats.max) * 100)}%` }} />
            </div>
          )}
          {needsPlan && canManage && (
            <Notice tone="warning" className="mt-4" title={t.planNeededTitle}
              action={role === "OWNER" ? <Button asChild size="sm"><Link to="/subscriber">{t.seePlans}</Link></Button> : undefined}>
              {role === "OWNER" ? t.planNeededOwner : t.planNeededAdmin}
            </Notice>
          )}
        </section>
      )}

      {canManage && !needsPlan && (
        <section aria-labelledby="invite" className="space-y-3">
          <h2 id="invite" className="text-lg font-semibold">{t.inviteTitle}</h2>
          <form onSubmit={invite} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="invite-email">{t.inviteEmail}</Label>
              <Input id="invite-email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.ao" />
            </div>
            <div className="space-y-2">
              <span className="block text-sm font-medium leading-none" id="invite-role">{t.inviteRole}</span>
              <div role="radiogroup" aria-labelledby="invite-role" className="inline-flex rounded-lg bg-muted p-1">
                {(["MEMBER", "ADMIN"] as const).filter((r) => r === "MEMBER" || role === "OWNER").map((r) => (
                  <button key={r} type="button" role="radio" aria-checked={inviteRole === r} onClick={() => setInviteRole(r)}
                    className={cn("h-9 rounded-md px-3 text-sm font-medium transition-[background-color,color] duration-(--dur-fast)",
                      inviteRole === r ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground")}>
                    {t.roles[r]}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" disabled={busy !== null || !email.trim() || seatsFull} className="sm:h-11">
              {busy === "invite" ? <Spinner /> : <MailPlus aria-hidden />}
              {t.inviteButton}
            </Button>
          </form>
          {seatsFull && <Notice tone="warning">{t.seatsFull}</Notice>}
          <p className="text-xs text-muted-foreground">{t.rolesHelp}</p>
        </section>
      )}

      <section aria-labelledby="members" className="space-y-3">
        <h2 id="members" className="text-lg font-semibold">{t.membersTitle}</h2>
        <ul className="divide-y rounded-xl border bg-card">
          {members.map((m) => {
            const manageable = m.role !== "OWNER" && (role === "OWNER" || (role === "ADMIN" && m.role === "MEMBER"));
            return (
              <li key={m.id} className="flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full border bg-background text-sm font-semibold uppercase">
                  {initials(m.name || m.email)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                </div>
                <div className="hidden text-right text-xs text-muted-foreground sm:block">
                  {t.joined.replace("{date}", formatDate(m.joinedAt) ?? "")}
                </div>
                <RoleChip role={m.role} label={t.roles[m.role]} />
                {manageable ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" className="size-11 md:size-9" aria-label={t.memberActions.replace("{name}", m.name)}>
                        <MoreHorizontal aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {role === "OWNER" && (
                        <DropdownMenuItem onSelect={() => run(`role-${m.id}`, () => organizationService.changeRole(m.id, m.role === "ADMIN" ? "MEMBER" : "ADMIN"), t.roleChanged)}>
                          {m.role === "ADMIN" ? t.makeMember : t.makeAdmin}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setConfirm({ kind: "remove", member: m })}>
                        {t.remove}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span className="size-11 md:size-9" aria-hidden />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {canManage && invites.length > 0 && (
        <section aria-labelledby="pending" className="space-y-3">
          <h2 id="pending" className="text-lg font-semibold">{t.pendingTitle}</h2>
          <ul className="divide-y rounded-xl border border-dashed">
            {invites.map((inv) => (
              <li key={inv.id} className="flex items-center gap-3 p-4">
                <MailPlus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{inv.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.roles[inv.role]} · {t.expires.replace("{date}", formatDate(inv.expiresAt) ?? "")}
                  </p>
                </div>
                <Button variant="ghost" size="sm" disabled={busy !== null}
                  onClick={() => run(`cancel-${inv.id}`, () => organizationService.cancelInvite(inv.id), t.inviteCanceled)}>
                  <X aria-hidden />
                  {t.cancelInvite}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {role && role !== "OWNER" && (
        <section className="border-t pt-6">
          <Button variant="outline" onClick={() => setConfirm({ kind: "leave" })}>{t.leave}</Button>
        </section>
      )}

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.kind === "leave" ? t.leaveTitle : t.removeTitle.replace("{name}", confirm?.member?.name ?? "")}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.kind === "leave" ? t.leaveBody : t.removeBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                const c = confirm;
                setConfirm(null);
                if (c?.kind === "leave") {
                  if (await run("leave", () => organizationService.leave(), t.left)) navigate("/dashboard");
                } else if (c?.member) {
                  await run(`remove-${c.member.id}`, () => organizationService.removeMember(c.member!.id), t.removed);
                }
              }}>
              {confirm?.kind === "leave" ? t.leave : t.remove}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { Company };

function initials(label: string) {
  const parts = label.split(/[\s@.]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[parts.length - 1]![0]! : label.slice(0, 2);
  return letters.toUpperCase();
}


