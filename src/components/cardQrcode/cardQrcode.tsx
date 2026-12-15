import { useMemo, useState, type ComponentProps } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, Lock, Pencil, ScanLine, Trash2 } from "lucide-react";

import { Button } from "../ui";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { QrCodeGenerated } from "../qrCodeGenerated";
import { PreviewQRCode } from "../previewQRCode";
import { StaticEditDialog } from "./staticEditDialog";
import { LockedQrDialog } from "./lockedQrDialog";
import { NotYoursDialog } from "./notYoursDialog";
import { DeleteQrcodeDialog } from "./deleteQrcodeDialog";
import { QR_ROW_GRID } from "./qrRowGrid";
import { QrStatusBadge, QrTypeBadge } from "./qrBadges";
import { formattedDate } from "@/utils";
import { useLang } from "@/hooks";
import type { QrType } from "@/service/api";
import { cn } from "@/lib/utils";
import type { QrContentType } from "@/lib/qr/qrContent";
import { CONTENT_TYPE_ICONS } from "../qrContent/contentTypeIcons";

interface CardQrcodeProps {
  id: string;
  image: string;
  title: string;
  link: string;
  date: string;
  scans: number;
  type?: QrType;
  isActive?: boolean;
  /** Acima do limite do plano: só se pode apagar. */
  locked?: boolean;
  /** Conta empresa: false quando o código é de outro membro (vê, mas não altera nem apaga). */
  canModify?: boolean;
  /** Conta empresa: quem o criou (mostrado por baixo do título). */
  createdByLabel?: string | null;
  /** Tipo de conteúdo (ícone antes do resumo). */
  contentType?: QrContentType | null;
  /** Posição na lista, para a entrada em cascata. */
  index?: number;
  /** Chamado depois de apagar, para a lista recarregar. */
  onDeleted?: () => void;
}

/** Botão de ícone com tooltip (alvo de 44 px em toque, 36 px com rato). */
function IconAction({
  label,
  className,
  children,
  ...props
}: ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          className={cn("size-11 md:size-9", className)}
          {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}

function ContentIcon({ type, label }: { type: QrContentType; label: string }) {
  const Icon = CONTENT_TYPE_ICONS[type];
  return (
    <>
      <Icon size={13} aria-hidden className="shrink-0" />
      <span className="sr-only">{label}: </span>
    </>
  );
}

function CardQrcode({
  id,
  image,
  title,
  link,
  date,
  scans,
  type,
  isActive = true,
  locked = false,
  canModify = true,
  createdByLabel = null,
  contentType,
  index = 0,
  onDeleted,
}: CardQrcodeProps) {
  const { translations } = useLang();
  const t = translations.components.CardQrcode;
  const [isVisibleDialogSaveImg, setIsVisibleDialogSaveImg] = useState(false);
  const [isOpenDialog, setIsOpenDialog] = useState(false);
  const [isLockedOpen, setIsLockedOpen] = useState(false);
  const showLocked = () => setIsLockedOpen(true);
  const [isNotYoursOpen, setIsNotYoursOpen] = useState(false);
  const showNotYours = () => setIsNotYoursOpen(true);
  const dateFormatted = useMemo(() => formattedDate(date), [date]);

  return (
    <li
      style={{ "--i": index } as React.CSSProperties}
      className={cn(
        "row-enter grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3 py-3 md:gap-x-4 md:px-4",
        QR_ROW_GRID,
        (!isActive || locked) && "bg-muted/40",
      )}>
      {locked ? (
        <div className="grid size-12 place-items-center rounded-lg border border-dashed border-destructive/50 text-destructive">
          <Lock className="size-5" aria-hidden />
        </div>
      ) : (
        <div className="size-12 overflow-hidden rounded-lg border bg-white p-1">
          <img src={image} alt="" className="size-full object-contain" />
        </div>
      )}

      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-medium">{title}</p>
          {type && <QrTypeBadge type={type} className="h-5 shrink-0 px-2" />}
        </div>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground" title={link}>
          {contentType && <ContentIcon type={contentType} label={translations.components.QrContent.types[contentType].label} />}
          <span className="truncate font-mono">{link}</span>
        </p>
        {createdByLabel && <p className="truncate text-xs text-muted-foreground">{createdByLabel}</p>}
      </div>

      <span className="hidden whitespace-nowrap text-sm text-muted-foreground tabular-nums xl:block">
        {dateFormatted}
      </span>

      {/* Móvel: segunda linha (estado, leituras, ações). Desktop: células da grelha. */}
      <div className="col-span-2 flex items-center justify-between gap-2 md:contents">
        <div className="flex items-center gap-2 md:contents">
          <span className="flex items-center gap-1.5 md:justify-self-start">
            {locked ? (
              <span className="inline-flex h-6 items-center gap-1 rounded-full border border-destructive/50 bg-destructive/8 px-2.5 text-xs font-medium text-destructive">
                <Lock className="size-3" aria-hidden />
                {t.locked.badge}
              </span>
            ) : (
              <QrStatusBadge isActive={isActive} />
            )}
          </span>
          <span
            className="flex items-center gap-1.5 font-mono text-sm tabular-nums md:justify-self-end"
            title={t.scans}>
            <ScanLine size={14} aria-hidden className="text-muted-foreground md:hidden" />
            {scans}
            <span className="sr-only">{t.scans}</span>
          </span>
        </div>

        <div
          role="group"
          aria-label={t.actions.replace("{title}", title)}
          className="-mr-2 flex items-center md:mr-0">
          <IconAction label={t.preview} onClick={locked ? showLocked : () => setIsOpenDialog(true)}>
            <Eye aria-hidden />
          </IconAction>
          <IconAction label={t.download} onClick={locked ? showLocked : () => setIsVisibleDialogSaveImg(true)}>
            <Download aria-hidden />
          </IconAction>
          {locked ? (
            <IconAction label={t.edit} onClick={showLocked}>
              <Pencil aria-hidden />
            </IconAction>
          ) : !canModify ? (
            <IconAction label={t.edit} onClick={showNotYours}>
              <Pencil aria-hidden />
            </IconAction>
          ) : type === "STATIC" ? (
            // Estático: o botão fica, mas explica porque não se pode editar.
            <Tooltip>
              <StaticEditDialog>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="size-11 md:size-9"
                    aria-label={t.edit}>
                    <Pencil aria-hidden />
                  </Button>
                </TooltipTrigger>
              </StaticEditDialog>
              <TooltipContent sideOffset={6}>{t.edit}</TooltipContent>
            </Tooltip>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-11 md:size-9"
                  asChild>
                  <Link to={`/dashboard/qrcode-edit/${id}`} aria-label={t.edit}>
                    <Pencil aria-hidden />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent sideOffset={6}>{t.edit}</TooltipContent>
            </Tooltip>
          )}
          {canModify ? (
          <Tooltip>
            <DeleteQrcodeDialog id={id} title={title} onDeleted={onDeleted}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t.delete}
                  className="size-11 md:size-9">
                  <Trash2 aria-hidden />
                </Button>
              </TooltipTrigger>
            </DeleteQrcodeDialog>
            <TooltipContent sideOffset={6}>{t.delete}</TooltipContent>
          </Tooltip>
          ) : (
            <IconAction label={t.delete} onClick={showNotYours}>
              <Trash2 aria-hidden />
            </IconAction>
          )}
        </div>
      </div>

      <LockedQrDialog open={isLockedOpen} onOpenChange={setIsLockedOpen} />
      <NotYoursDialog open={isNotYoursOpen} onOpenChange={setIsNotYoursOpen} />
      <PreviewQRCode
        title={title}
        image={image}
        dateFormatted={dateFormatted}
        link={link}
        isOpen={isOpenDialog}
        setIsOpen={setIsOpenDialog}
      />
      <QrCodeGenerated
        id={id}
        isOpen={isVisibleDialogSaveImg}
        setIsOpen={setIsVisibleDialogSaveImg}
        qrcode={image}
      />
    </li>
  );
}

export { CardQrcode };
