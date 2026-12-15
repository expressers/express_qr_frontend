import { useId, useState, type FormEvent } from "react";
import { Check, FolderPlus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Spinner,
} from "../ui";
import { useLang } from "@/hooks";
import { useFolders } from "@/hooks/use_folders";
import { useProjects } from "@/hooks/use_projects";
import { getErrorCode, getErrorMessage } from "@/utils";

const MAX_NAME = 60;

interface FolderManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Chamado depois de apagar uma pasta (a lista pode estar filtrada por ela). */
  onDeleted?: (id: string) => void;
  /** Chamado com a pasta acabada de criar (ex.: escolhê-la no gerador). */
  onCreated?: (id: string) => void;
}

/** Diálogo para criar, renomear e apagar pastas. Apagar pede confirmação na própria linha. */
function FolderManager({ open, onOpenChange, onDeleted, onCreated }: FolderManagerProps) {
  const { translations } = useLang();
  const t = translations.components.Folders;
  const { folders, isLoading, create, rename, remove } = useFolders();
  const { projects } = useProjects();
  const projectName = (id?: string | null) => (id ? projects?.find((p) => p.id === id)?.name : undefined);
  const base = useId();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  function failure(error: unknown) {
    const code = getErrorCode(error);
    toast.error(code === "FOLDER_NAME_TAKEN" ? t.taken : getErrorMessage(error, translations.errors, t.failed));
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy("new");
    try {
      const folder = await create(name);
      setName("");
      toast.success(t.created);
      onCreated?.(folder.id);
    } catch (error) {
      failure(error);
    } finally {
      setBusy(null);
    }
  }

  async function onRename(event: FormEvent) {
    event.preventDefault();
    if (!editing?.name.trim()) return;
    setBusy(editing.id);
    try {
      await rename(editing.id, editing.name);
      setEditing(null);
    } catch (error) {
      failure(error);
    } finally {
      setBusy(null);
    }
  }

  async function onDelete(id: string) {
    setBusy(id);
    try {
      await remove(id);
      setConfirming(null);
      toast.success(t.deleted);
      onDeleted?.(id);
    } catch (error) {
      failure(error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.manage}</DialogTitle>
          <DialogDescription className="sr-only">{t.manage}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onCreate} className="flex gap-2">
          <label htmlFor={`${base}-new`} className="sr-only">
            {t.namePlaceholder}
          </label>
          <Input
            id={`${base}-new`}
            value={name}
            maxLength={MAX_NAME}
            placeholder={t.namePlaceholder}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" disabled={!name.trim() || busy === "new"} className="shrink-0">
            {busy === "new" ? <Spinner /> : <FolderPlus aria-hidden />}
            {t.create}
          </Button>
        </form>

        <div className="-mx-1 max-h-80 overflow-y-auto px-1">
          {isLoading && !folders ? (
            <div className="grid place-items-center py-8">
              <Spinner />
            </div>
          ) : !folders?.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t.empty}</p>
          ) : (
            <ul className="divide-y">
              {folders.map((folder) => (
                <li key={folder.id} className="flex min-h-12 items-center gap-2 py-1.5">
                  {editing?.id === folder.id ? (
                    <form onSubmit={onRename} className="flex flex-1 items-center gap-1">
                      <label htmlFor={`${base}-${folder.id}`} className="sr-only">
                        {t.rename}
                      </label>
                      <Input
                        id={`${base}-${folder.id}`}
                        value={editing?.name ?? ""}
                        maxLength={MAX_NAME}
                        autoFocus
                        autoComplete="off"
                        onKeyDown={(event) => event.key === "Escape" && (event.stopPropagation(), setEditing(null))}
                        onChange={(event) => setEditing({ id: folder.id, name: event.target.value })}
                      />
                      <Button type="submit" size="icon-sm" aria-label={t.save} disabled={busy === folder.id}>
                        {busy === folder.id ? <Spinner /> : <Check aria-hidden />}
                      </Button>
                      <Button type="button" size="icon-sm" variant="ghost" aria-label={t.cancel} onClick={() => setEditing(null)}>
                        <X aria-hidden />
                      </Button>
                    </form>
                  ) : confirming === folder.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2" role="alert">
                      <p className="min-w-0 flex-1 text-sm">{t.deleteConfirm.replace("{name}", folder.name)}</p>
                      <Button size="sm" variant="destructive" disabled={busy === folder.id} onClick={() => onDelete(folder.id)}>
                        {busy === folder.id && <Spinner />}
                        {t.delete}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                        {t.cancel}
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {folder.name}
                        {projectName(folder.projectId) && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">{projectName(folder.projectId)}</span>
                        )}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {(folder.qrCount === 1 ? t.countOne : t.count).replace("{count}", String(folder.qrCount))}
                      </span>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`${t.rename}: ${folder.name}`}
                        onClick={() => setEditing({ id: folder.id, name: folder.name })}>
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`${t.delete}: ${folder.name}`}
                        onClick={() => setConfirming(folder.id)}>
                        <Trash2 aria-hidden />
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { FolderManager };
