import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
} from "../ui";
import { useLang } from "@/hooks";

/** Aviso ao tentar usar um código QR bloqueado por exceder o limite do plano. */
function LockedQrDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { translations } = useLang();
  const t = translations.components.CardQrcode.locked;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <span className="mb-1 grid size-10 place-items-center rounded-full border border-destructive/40 bg-destructive/8 text-destructive">
            <Lock className="size-5" aria-hidden />
          </span>
          <AlertDialogTitle>{t.title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>{t.why}</p>
              <p>{t.howTo}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.close}</AlertDialogCancel>
          <Button asChild>
            <Link to="/subscriber">{t.plans}</Link>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { LockedQrDialog };
