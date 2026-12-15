import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Check, Folder, FolderInput, FolderMinus, FolderPlus, MoreHorizontal, Pencil, QrCode, Trash2, X } from "lucide-react";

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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Spinner,
} from "@/components";
import { Notice } from "@/components/notice";
import { useGetMeplan, useLang } from "@/hooks";
import { reloadFolders, useFolders } from "@/hooks/use_folders";
import { reloadProjects, useProjects } from "@/hooks/use_projects";
import { getErrorCode, getErrorMessage } from "@/utils";

const MAX_NAME = 60;

type Confirm = { kind: "project" } | { kind: "folder"; id: string; name: string };

/** Um projecto: as suas pastas, criar e mover pastas, e atalhos para os códigos QR. */
function ProjectDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { translations } = useLang();
  const t = translations.pages.Projects;
  const tf = translations.components.Folders;
  const { data: myPlan } = useGetMeplan();
  const { projects, isLoading, rename: renameProject, remove: removeProject } = useProjects();
  const { folders, create, rename, move, remove } = useFolders();

  const [folderName, setFolderName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const allowed = Boolean(myPlan?.plan.features.projects);

  // As contagens mudam quando se criam ou movem códigos noutros ecrãs: actualiza ao abrir.
  useEffect(() => {
    void reloadProjects();
    void reloadFolders();
  }, []);
  const project = projects?.find((p) => p.id === id);
  const inProject = (folders ?? []).filter((f) => f.projectId === id);
  const loose = (folders ?? []).filter((f) => !f.projectId);

  async function run(key: string, action: () => Promise<unknown>, success?: string) {
    setBusy(key);
    try {
      await action();
      if (success) toast.success(success);
      void reloadProjects();
      return true;
    } catch (error) {
      const code = getErrorCode(error);
      toast.error(
        code === "FOLDER_NAME_TAKEN" ? tf.taken : code === "PROJECT_NAME_TAKEN" ? t.taken : getErrorMessage(error, translations.errors, t.failed),
      );
      return false;
    } finally {
      setBusy(null);
    }
  }

  if (isLoading && !projects) {
    return (
      <div className="mx-auto max-w-4xl space-y-6" aria-busy="true">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-xl space-y-4 pt-8 text-center">
        <p className="font-medium">{t.notFound}</p>
        <Button asChild variant="outline">
          <Link to="/dashboard/projects">
            <ArrowLeft aria-hidden />
            {t.back}
          </Link>
        </Button>
      </div>
    );
  }

  async function onCreateFolder(event: FormEvent) {
    event.preventDefault();
    if (!folderName.trim()) return;
    const ok = await run("new", () => create(folderName, id), tf.created);
    if (ok) setFolderName("");
  }

  async function onRename(event: FormEvent) {
    event.preventDefault();
    if (!editing?.name.trim()) return;
    const target = editing;
    const ok = await run(target.id, () => (target.id === id ? renameProject(id, target.name) : rename(target.id, target.name)));
    if (ok) setEditing(null);
  }

  async function onConfirm() {
    if (!confirm) return;
    if (confirm.kind === "project") {
      const ok = await run("delete-project", () => removeProject(id), t.deleted);
      if (ok) navigate("/dashboard/projects");
    } else {
      await run(confirm.id, () => remove(confirm.id), tf.deleted);
    }
    setConfirm(null);
  }

  const renamingProject = editing?.id === id;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-3">
        <Link to="/dashboard/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          {t.title}
        </Link>
        <header className="flex flex-wrap items-start justify-between gap-4">
          {renamingProject ? (
            <form onSubmit={onRename} className="flex min-w-0 flex-1 items-center gap-2">
              <Label htmlFor="project-rename" className="sr-only">
                {t.rename}
              </Label>
              <Input
                id="project-rename"
                value={editing.name}
                maxLength={MAX_NAME}
                autoFocus
                autoComplete="off"
                className="max-w-md text-lg font-semibold"
                onKeyDown={(event) => event.key === "Escape" && setEditing(null)}
                onChange={(event) => setEditing({ id, name: event.target.value })}
              />
              <Button type="submit" size="icon" aria-label={tf.save} disabled={busy === id}>
                {busy === id ? <Spinner /> : <Check aria-hidden />}
              </Button>
              <Button type="button" size="icon" variant="ghost" aria-label={tf.cancel} onClick={() => setEditing(null)}>
                <X aria-hidden />
              </Button>
            </form>
          ) : (
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.eyebrowProject}</p>
              <h1 className="truncate text-2xl font-semibold tracking-tight">{project.name}</h1>
              <p className="text-sm text-muted-foreground tabular-nums">
                {(project.folderCount === 1 ? t.folderOne : t.folders).replace("{count}", String(project.folderCount))}
                {" · "}
                {(project.qrCount === 1 ? t.qrOne : t.qrs).replace("{count}", String(project.qrCount))}
              </p>
            </div>
          )}
          {!renamingProject && (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to={`/dashboard/my-qrcodes?project=${id}`}>
                  <QrCode aria-hidden />
                  {t.seeCodes}
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label={t.actions}>
                    <MoreHorizontal aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={!allowed} onSelect={() => setEditing({ id, name: project.name })}>
                    <Pencil aria-hidden />
                    {t.rename}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ kind: "project" })}>
                    <Trash2 aria-hidden />
                    {t.delete}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </header>
      </div>

      {!allowed && (
        <Notice
          tone="warning"
          title={t.downgradedTitle}
          action={
            <Button asChild size="sm">
              <Link to="/dashboard/subscription">{t.seePlans}</Link>
            </Button>
          }>
          {t.downgradedBody}
        </Notice>
      )}

      {allowed && (
        <section aria-labelledby="new-folder" className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
          <h2 id="new-folder" className="text-sm font-semibold">
            {t.addFolders}
          </h2>
          <form onSubmit={onCreateFolder} className="flex flex-col gap-2 sm:flex-row">
            <Label htmlFor="project-folder" className="sr-only">
              {tf.namePlaceholder}
            </Label>
            <Input
              id="project-folder"
              value={folderName}
              maxLength={MAX_NAME}
              placeholder={t.folderPlaceholder}
              autoComplete="off"
              onChange={(event) => setFolderName(event.target.value)}
            />
            <Button type="submit" disabled={busy === "new" || !folderName.trim()} className="shrink-0">
              {busy === "new" ? <Spinner /> : <FolderPlus aria-hidden />}
              {tf.create}
            </Button>
          </form>
          {loose.length > 0 && (
            <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center">
              <span className="text-sm text-muted-foreground">{t.moveExisting}</span>
              <Select value="" onValueChange={(folderId) => run(folderId, () => move(folderId, id), t.moved)}>
                <SelectTrigger aria-label={t.moveExisting} className="w-full min-w-0 sm:w-64">
                  <SelectValue placeholder={t.choosePlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {loose.map((folder) => (
                    <SelectItem key={folder.id} value={folder.id}>
                      {folder.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="project-folders" className="space-y-3">
        <h2 id="project-folders" className="text-lg font-semibold">
          {t.foldersTitle}
        </h2>
        {inProject.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Folder className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
            <p className="font-medium">{t.noFoldersTitle}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t.noFoldersBody}</p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {inProject.map((folder) => (
              <li key={folder.id} className="flex min-h-16 items-center gap-3 px-4 py-2">
                {editing?.id === folder.id ? (
                  <form onSubmit={onRename} className="flex flex-1 items-center gap-1">
                    <Label htmlFor={`rename-${folder.id}`} className="sr-only">
                      {tf.rename}
                    </Label>
                    <Input
                      id={`rename-${folder.id}`}
                      value={editing.name}
                      maxLength={MAX_NAME}
                      autoFocus
                      autoComplete="off"
                      onKeyDown={(event) => event.key === "Escape" && setEditing(null)}
                      onChange={(event) => setEditing({ id: folder.id, name: event.target.value })}
                    />
                    <Button type="submit" size="icon-sm" aria-label={tf.save} disabled={busy === folder.id}>
                      {busy === folder.id ? <Spinner /> : <Check aria-hidden />}
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={tf.cancel} onClick={() => setEditing(null)}>
                      <X aria-hidden />
                    </Button>
                  </form>
                ) : (
                  <>
                    <Link
                      to={`/dashboard/my-qrcodes?folder=${folder.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                      <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate text-sm font-medium">{folder.name}</span>
                    </Link>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                      {(folder.qrCount === 1 ? tf.countOne : tf.count).replace("{count}", String(folder.qrCount))}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`${t.folderActions}: ${folder.name}`}>
                          {busy === folder.id ? <Spinner /> : <MoreHorizontal aria-hidden />}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={`/dashboard/my-qrcodes?folder=${folder.id}`}>
                            <FolderInput aria-hidden />
                            {t.openFolder}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setEditing({ id: folder.id, name: folder.name })}>
                          <Pencil aria-hidden />
                          {tf.rename}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => run(folder.id, () => move(folder.id, null), t.removedFromProject)}>
                          <FolderMinus aria-hidden />
                          {t.removeFromProject}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ kind: "folder", id: folder.id, name: folder.name })}>
                          <Trash2 aria-hidden />
                          {tf.delete}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "project" ? t.deleteTitle.replace("{name}", project.name) : tf.delete}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "project" ? t.deleteBody : confirm ? tf.deleteConfirm.replace("{name}", confirm.name) : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tf.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void onConfirm();
              }}
              className="bg-destructive text-white hover:bg-destructive/90">
              {busy && <Spinner />}
              {confirm?.kind === "project" ? t.delete : tf.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { ProjectDetail };
