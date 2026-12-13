import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Spinner,
} from "../ui";
import { Segmented } from "@/components/qrContent/segmented";
import { useLang } from "@/hooks";
import { adminService, type AdminUser } from "@/service/api";
import { getErrorMessage } from "@/utils";

type Role = "USER" | "STAFF" | "ADMIN";

/** Mudar o papel: cliente (USER), equipa (STAFF) ou administrador (ADMIN). Só administradores. */
function RoleDialog({ user, onClose, onDone }: { user: AdminUser | null; onClose: () => void; onDone: () => void }) {
  const { translations } = useLang();
  const t = translations.pages.Admin;
  const roles = t.roles as Record<string, string>;
  const [role, setRole] = useState<Role>((user?.role as Role) ?? "USER");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!user) return;
    try {
      setBusy(true);
      await adminService.changeRole(user.id, role);
      toast.success(t.roleDialog.success);
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.roleDialog.error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={!!user} onOpenChange={(open) => !open && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.roleDialog.title}</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            {t.roleDialog.description.replace("{email}", user?.email ?? "")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <span id="role-dialog-label" className="sr-only">{t.roleDialog.title}</span>
        <Segmented<Role>
          labelledBy="role-dialog-label"
          value={role}
          onChange={setRole}
          options={(["USER", "STAFF", "ADMIN"] as Role[]).map((value) => ({ value, label: roles[value] }))}
        />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t.roleDialog.cancel}</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy || role === user?.role}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}>
            {busy && <Spinner />}
            {t.roleDialog.submit}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { RoleDialog };
