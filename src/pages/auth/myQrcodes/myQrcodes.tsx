import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, FolderCog, QrCode, Search as SearchIcon, SearchX, TriangleAlert, X } from "lucide-react";

import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components";
import { FolderManager } from "@/components/folders";
import { CONTENT_TYPE_ICONS } from "@/components/qrContent";
import {
  CardQrcode,
  QrEmptyState,
  QrList,
  QrListHeader,
  QrListSkeleton,
} from "@/components/cardQrcode";
import { CreateQrcode } from "@/components/createQrcode";
import { images } from "@/assets";
import { useDebouncedValue, useGetQrcodes, useLang, useQrPermissions } from "@/hooks";
import { useFolders } from "@/hooks/use_folders";
import { useProjects } from "@/hooks/use_projects";
import { qrCodeService, type QrListFilters } from "@/service/api";
import { QR_CONTENT_TYPES, summarizeContent, type QrContentType } from "@/lib/qr/qrContent";
import { getImageUrl } from "@/config";
import { cn } from "@/lib/utils";

type StatusFilter = "ACTIVE" | "INACTIVE" | "ALL";
const ALL = "__all";

const PAGE_SIZE = 6;

function MyQrcodes() {
  const { translations } = useLang();
  const permissionsFor = useQrPermissions();
  const t = translations.pages.MyQrcodes;
  const tf = translations.components.Folders;
  const tc = translations.components.QrContent;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim(), 300);
  const [contentType, setContentType] = useState<QrContentType | typeof ALL>(ALL);
  // Projecto e pasta podem vir no link (ex.: a partir da página de um projecto).
  const [searchParams, setSearchParams] = useSearchParams();
  const [project, setProjectState] = useState<string>(() => searchParams.get("project") ?? ALL);
  const [folder, setFolderState] = useState<string>(() => searchParams.get("folder") ?? ALL);
  const tp = translations.pages.Projects;
  const [tag, setTag] = useState<string>(ALL);
  const [tags, setTags] = useState<string[]>([]);
  const [managing, setManaging] = useState(false);
  const { folders } = useFolders();
  const { projects } = useProjects();

  /** Mantém o link em sintonia com os filtros de projecto e pasta (para partilhar ou voltar atrás). */
  const syncParams = (next: { project?: string; folder?: string }) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined) continue;
      if (value === ALL) params.delete(key);
      else params.set(key, value);
    }
    setSearchParams(params, { replace: true });
  };
  const setProject = (value: string) => {
    setProjectState(value);
    setFolderState(ALL);
    syncParams({ project: value, folder: ALL });
  };
  const setFolder = (value: string) => {
    setFolderState(value);
    syncParams({ folder: value });
  };
  // Com um projecto escolhido, a lista de pastas mostra só as dele.
  const visibleFolders = project === ALL ? folders : folders?.filter((f) => f.projectId === project);

  useEffect(() => {
    qrCodeService.tags().then(setTags, () => setTags([]));
  }, []);

  // Os filtros são aplicados no servidor: a paginação e o total respeitam-nos.
  const filters: QrListFilters = {
    ...(statusFilter !== "ALL" && { isActive: statusFilter === "ACTIVE" }),
    ...(search && { search }),
    ...(contentType !== ALL && { contentType: [contentType] }),
    ...(folder !== ALL && { folderId: folder }),
    ...(folder === ALL && project !== ALL && { projectId: project }),
    ...(tag !== ALL && { tag }),
  };
  const filtered = Object.keys(filters).length > 0;
  const { data, total, isLoading, error, page, setPage, totalPages, hasMore, refetchQrcodes } =
    useGetQrcodes(PAGE_SIZE, filters);

  // Mudar um filtro volta à primeira página.
  const filterKey = JSON.stringify(filters);
  useEffect(() => {
    setPage(1);
  }, [filterKey, setPage]);

  const changeFilter = (filter: StatusFilter) => setStatusFilter(filter);
  const clearAll = () => {
    setStatusFilter("ALL");
    setSearchText("");
    setContentType(ALL);
    setProjectState(ALL);
    setFolderState(ALL);
    syncParams({ project: ALL, folder: ALL });
    setTag(ALL);
  };

  const items = useMemo(() => {
    return (data ?? []).map((item) => ({
      id: item.id,
      title: item.title || t.noTitle,
      link:
        (summarizeContent(item.contentType, item.contentData) ?? item.targetUrl ?? item.staticContent)?.replace(
          /^https?:\/\//,
          "",
        ) || t.noLink,
      contentType: item.contentType,
      date: item.createdAt,
      scans: item.scanCount ?? 0,
      type: item.type,
      isActive: item.isActive,
      locked: item.locked === true,
      ...permissionsFor(item),
      image: getImageUrl(item.imageUrl ?? undefined) || images.qrCode.qr_code1,
    }));
  }, [data, t, permissionsFor]);

  // `data` é null até ao primeiro pedido terminar: nunca mostrar "vazio" nesse intervalo.
  const isPending = isLoading || data === null;

  const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: t.all },
    { value: "ACTIVE", label: t.active },
    { value: "INACTIVE", label: t.inactive },
  ];

  const handleDeleted = () => {
    // Se a página ficou vazia, recua uma página; senão recarrega a atual.
    if ((data?.length ?? 0) <= 1 && page > 1) {
      setPage((p) => p - 1);
    } else {
      refetchQrcodes();
    }
  };

  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">
            <span className="font-mono tabular-nums">{t.total.replace("{total}", String(total))}</span>
          </p>
        </div>
        <Button asChild className="hidden sm:inline-flex">
          <Link to="/dashboard/qrcode-generator">{translations.components.CreateQrcode.cta}</Link>
        </Button>
      </header>

      {/* Barra de ferramentas: pesquisa, filtros e pastas (tudo no servidor) */}
      <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-sm sm:flex-1">
          <label htmlFor="qr-search" className="sr-only">
            {t.search}
          </label>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="qr-search"
            type="search"
            value={searchText}
            placeholder={t.searchPlaceholder}
            autoComplete="off"
            className="pl-9"
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
        <div
          role="group"
          aria-label={t.filter}
          className="inline-flex w-full rounded-full border bg-card p-1 sm:w-auto">
          {statusFilters.map((filter) => {
            const selected = statusFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={selected}
                onClick={() => changeFilter(filter.value)}
                className={cn(
                  "h-9 flex-1 rounded-full px-4 text-sm font-medium transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) active:scale-[.97] sm:flex-none",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}>
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={contentType} onValueChange={(value) => setContentType(value as QrContentType | typeof ALL)}>
          <SelectTrigger aria-label={t.filterType} className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t.allTypes}</SelectItem>
            {QR_CONTENT_TYPES.map((type) => {
              const Icon = CONTENT_TYPE_ICONS[type];
              return (
                <SelectItem key={type} value={type}>
                  <Icon aria-hidden className="size-4" />
                  {tc.types[type].label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {projects && projects.length > 0 && (
          <Select value={project} onValueChange={setProject}>
            <SelectTrigger aria-label={tp.label} className="w-full min-w-0 sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tp.all}</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={folder} onValueChange={setFolder}>
          <SelectTrigger aria-label={tf.label} className="w-full min-w-0 sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{tf.all}</SelectItem>
            {project === ALL && <SelectItem value="none">{tf.unfiled}</SelectItem>}
            {visibleFolders?.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {tags.length > 0 && (
          <Select value={tag} onValueChange={setTag}>
            <SelectTrigger aria-label={t.filterTag} className="w-full min-w-0 sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t.allTags}</SelectItem>
              {tags.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Button type="button" variant="ghost" onClick={() => setManaging(true)}>
          <FolderCog aria-hidden />
          {tf.manage}
        </Button>
        {filtered && (
          <Button type="button" variant="ghost" onClick={clearAll}>
            <X aria-hidden />
            {t.clearAll}
          </Button>
        )}
      </div>
      </div>

      <FolderManager
        open={managing}
        onOpenChange={setManaging}
        onDeleted={(id) => {
          if (folder === id) setFolder(ALL);
          else refetchQrcodes();
        }}
      />

      {isPending && !error ? (
        <QrListSkeleton count={PAGE_SIZE} />
      ) : error ? (
        <QrEmptyState
          role="alert"
          icon={TriangleAlert}
          title={t.loadError}
          action={
            <Button variant="outline" onClick={() => refetchQrcodes()}>
              {t.retry}
            </Button>
          }
        />
      ) : items.length === 0 && filtered ? (
        <QrEmptyState
          icon={SearchX}
          title={t.noQrFiltered}
          action={
            <Button variant="outline" onClick={clearAll}>
              {t.clearAll}
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <QrEmptyState
          icon={QrCode}
          title={t.noQr}
          body={t.emptyBody}
          action={<CreateQrcode className="w-full max-w-xs" />}
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border bg-card">
            <QrListHeader
              labels={{
                qr: t.colQr,
                created: t.colCreated,
                status: t.colStatus,
                scans: t.colScans,
                actions: t.colActions,
              }}
            />
            <QrList className="rounded-none border-0">
              {items.map((item, index) => (
                <CardQrcode {...item} index={index} key={item.id} onDeleted={handleDeleted} />
              ))}
            </QrList>
          </div>
          <CreateQrcode />
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label={t.title}
          className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
            <span className="hidden sm:inline">
              {t.showing
                .replace("{from}", String(from))
                .replace("{to}", String(to))
                .replace("{total}", String(total))}
              {" · "}
            </span>
            {t.pageOf.replace("{page}", String(page)).replace("{total}", String(totalPages))}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-11 md:h-10"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}>
              <ChevronLeft aria-hidden />
              {t.previous}
            </Button>
            <Button
              variant="outline"
              className="h-11 md:h-10"
              disabled={!hasMore}
              onClick={() => hasMore && setPage((p) => p + 1)}>
              {t.next}
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}

export { MyQrcodes };
