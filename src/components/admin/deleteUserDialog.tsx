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
  Input,
  Spinner,
} from "../ui";
import { useLang } from "@/hooks";
import { adminService, type AdminUser } from "@/service/api";
import { getErrorMessage } from "@/utils";

/**
 * Eliminação de uma conta pela gestão. Irreversível, por isso pede o email escrito à mão
 * antes de activar o botão (o servidor recusa apagar o último administrador e a si próprio).
 */
function DeleteUserDialog({ user, onClose, onDone }: { user: AdminUser | null; onClose: () => void; onDone: () => void }) {
  const { translations } = useLang();
  const t = translations.pages.Admin.deleteDialog;
  const [typed, setTyped] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const matches = !!user && typed.trim().toLowerCase() === user.email.toLowerCase();

  async function confirm() {
    if (!user || !matches) return;
    try {
      setIsLoading(true);
      await adminService.deleteUser(user.id);
      toast.success(t.success);
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.error));
    } finally {
      setIsLoading(false);
    }
  }

  const qrTotal = user ? user.counts.static + user.counts.dynamic : 0;

  return (
    <AlertDialog open={!!user} onOpenChange={(open) => !open && !isLoading && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">{t.title.replace("{email}", user?.email ?? "")}</AlertDialogTitle>
          <AlertDialogDescription>{t.description.replace("{n}", String(qrTotal))}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label htmlFor="delete-user-confirm" className="text-sm font-medium">
            {t.confirmLabel}
          </label>
          <Input
            id="delete-user-confirm"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={user?.email}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>{t.cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!matches || isLoading}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}>
            {isLoading && <Spinner />}
            {t.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { DeleteUserDialog };
