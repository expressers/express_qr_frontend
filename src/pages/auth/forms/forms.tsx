import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ClipboardList, Plus } from "lucide-react";

import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton, Spinner } from "@/components";
import { Notice } from "@/components/notice";
import { useFormatDate, useGetMeplan, useLang } from "@/hooks";
import { useFolders } from "@/hooks/use_folders";
import { useProjects } from "@/hooks/use_projects";
import { formService, type FormItem } from "@/service/api";
import { getErrorMessage } from "@/utils";
import { cn } from "@/lib/utils";

const ALL = "__all";

/** Lista de formulários, com filtro por projecto e pasta, e o botão para criar um novo. */
function Forms() {
  const { translations } = useLang();
  const t = translations.pages.Forms;
  const formatDate = useFormatDate();
  const navigate = useNavigate();
  const { data: myPlan, isLoading: planLoading } = useGetMeplan();
  const { projects } = useProjects();
  const { folders } = useFolders();
  const [forms, setForms] = useState<FormItem[] | null>(null);
  const [project, setProject] = useState(ALL);
  const [folder, setFolder] = useState(ALL);
  const [creating, setCreating] = useState(false);

  const allowed = Boolean(myPlan?.plan.features.forms);
  const visibleFolders = project === ALL ? folders : folders?.filter((f) => f.projectId === project);

  useEffect(() => {
    let alive = true;
    setForms(null);
    formService
      .list({
        ...(folder !== ALL && { folderId: folder }),
        ...(folder === ALL && project !== ALL && { projectId: project }),
      })
      .then(
        (list) => alive && setForms(list),
        () => alive && setForms([]),
      );
    return () => {
      alive = false;
    };
  }, [project, folder]);

  async function create() {
    setCreating(true);
    try {
      const form = await formService.create({ title: t.untitled, folderId: folder !== ALL && folder !== "none" ? folder : null });
      navigate(`/dashboard/forms/${form.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.createFailed));
      setCreating(false);
    }
  }

  const loading = planLoading || forms === null;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t.subtitle}</p>
        </div>
        {allowed && (
          <Button onClick={create} disabled={creating} size="lg">
            {creating ? <Spinner /> : <Plus aria-hidden />}
            {t.new}
          </Button>
        )}
      </header>

      {!planLoading && !allowed && (
        <Notice
          tone={forms?.length ? "warning" : "info"}
          title={forms?.length ? t.downgradedTitle : t.lockedTitle}
          action={
            <Button asChild size="sm">
              <Link to="/dashboard/subscription">{t.seePlans}</Link>
            </Button>
          }>
          {forms?.length ? t.downgradedBody : t.lockedBody}
        </Notice>
      )}

      {(projects?.length || folders?.length) && (allowed || forms?.length) ? (
        <div className="flex flex-wrap gap-2">
          {projects && projects.length > 0 && (
            <Select
              value={project}
              onValueChange={(value) => {
                setProject(value);
                setFolder(ALL);
              }}>
              <SelectTrigger aria-label={translations.pages.Projects.label} className="w-full min-w-0 sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t.allProjects}</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={folder} onValueChange={setFolder}>
            <SelectTrigger aria-label={translations.components.Folders.label} className="w-full min-w-0 sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t.allFolders}</SelectItem>
              {project === ALL && <SelectItem value="none">{t.unfiled}</SelectItem>}
              {visibleFolders?.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : forms && forms.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={t.title}>
          {forms.map((form) => (
            <li key={form.id}>
              <Link
                to={`/dashboard/forms/${form.id}`}
                className="group flex h-full min-h-36 flex-col justify-between gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-ring">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-background">
                    <ClipboardList className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium">{form.title || t.untitled}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(form.updatedAt) && t.updated.replace("{date}", formatDate(form.updatedAt) ?? "")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {(form.responseCount === 1 ? t.responseOne : t.responses).replace("{count}", String(form.responseCount))}
                  </span>
                  <span
                    className={cn(
                      "inline-flex h-6 items-center rounded-full border px-2.5 font-medium",
                      form.isAccepting ? "border-brand/40 text-brand" : "border-input text-muted-foreground",
                    )}>
                    {form.isAccepting ? t.accepting : t.closed}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        allowed && (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <ClipboardList className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
            <p className="font-medium">{t.emptyTitle}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t.emptyBody}</p>
            <Button onClick={create} disabled={creating} className="mt-5">
              {creating ? <Spinner /> : <Plus aria-hidden />}
              {t.new}
            </Button>
          </div>
        )
      )}
    </div>
  );
}

export { Forms };
