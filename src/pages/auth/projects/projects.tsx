import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ChevronRight, FolderKanban, Plus } from "lucide-react";

import { Button, Input, Label, Skeleton, Spinner } from "@/components";
import { Notice } from "@/components/notice";
import { useGetMeplan, useLang } from "@/hooks";
import { reloadProjects, useProjects } from "@/hooks/use_projects";
import { reloadFolders } from "@/hooks/use_folders";
import { getErrorCode, getErrorMessage } from "@/utils";

const MAX_NAME = 60;

/** Projectos: agrupam pastas (ex.: "Cartões de visita" com as pastas "Direcção" e "Comercial"). */
function Projects() {
  const { translations } = useLang();
  const t = translations.pages.Projects;
  const { data: myPlan, isLoading: planLoading } = useGetMeplan();
  const { projects, isLoading, create } = useProjects();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const allowed = Boolean(myPlan?.plan.features.projects);

  // As contagens mudam quando se criam ou movem códigos noutros ecrãs: actualiza ao abrir.
  useEffect(() => {
    void reloadProjects();
    void reloadFolders();
  }, []);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await create(name);
      setName("");
      toast.success(t.created);
    } catch (error) {
      toast.error(getErrorCode(error) === "PROJECT_NAME_TAKEN" ? t.taken : getErrorMessage(error, translations.errors, t.failed));
    } finally {
      setBusy(false);
    }
  }

  const loading = planLoading || (isLoading && !projects);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.eyebrow}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        </div>
      ) : (
        <>
          {!allowed ? (
            <Notice
              tone={projects?.length ? "warning" : "info"}
              title={projects?.length ? t.downgradedTitle : t.lockedTitle}
              action={
                <Button asChild size="sm">
                  <Link to="/dashboard/subscription">{t.seePlans}</Link>
                </Button>
              }>
              {projects?.length ? t.downgradedBody : t.lockedBody}
            </Notice>
          ) : (
            <form onSubmit={onCreate} className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
              <Label htmlFor="project-name">{t.newLabel}</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="project-name"
                  value={name}
                  maxLength={MAX_NAME}
                  placeholder={t.namePlaceholder}
                  autoComplete="off"
                  onChange={(event) => setName(event.target.value)}
                />
                <Button type="submit" disabled={busy || !name.trim()} className="shrink-0">
                  {busy ? <Spinner /> : <Plus aria-hidden />}
                  {t.create}
                </Button>
              </div>
            </form>
          )}

          {projects && projects.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2" aria-label={t.title}>
              {projects.map((project) => (
                <li key={project.id}>
                  <Link
                    to={`/dashboard/projects/${project.id}`}
                    className="group flex min-h-24 items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg border bg-background">
                      <FolderKanban className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-medium">{project.name}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">
                        {(project.folderCount === 1 ? t.folderOne : t.folders).replace("{count}", String(project.folderCount))}
                        {" · "}
                        {(project.qrCount === 1 ? t.qrOne : t.qrs).replace("{count}", String(project.qrCount))}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            allowed && (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <FolderKanban className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
                <p className="font-medium">{t.emptyTitle}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t.emptyBody}</p>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}

export { Projects };
