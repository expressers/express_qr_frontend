import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from "../ui";
import { useLang } from "@/hooks";

/** Aviso ao tentar editar um QR estático: o conteúdo está gravado na imagem e não pode mudar. */
function StaticEditDialog({ children }: { children: ReactNode }) {
  const { translations } = useLang();
  const t = translations.components.CardQrcode.staticLocked;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <span className="mb-1 grid size-10 place-items-center rounded-full border border-warning/45 bg-warning/10 text-warning">
            <TriangleAlert className="size-5" aria-hidden />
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
            <Link to="/dashboard/qrcode-generator">{t.createDynamic}</Link>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { StaticEditDialog };
