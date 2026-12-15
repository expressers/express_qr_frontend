import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Download, Inbox, Star, Trash2 } from "lucide-react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
  Spinner,
} from "@/components";
import { useFormatDate, useLang } from "@/hooks";
import { formService, type FieldSummary, type FormAnswer, type FormItem, type FormResponseItem } from "@/service/api";
import { getErrorMessage } from "@/utils";
import { cn } from "@/lib/utils";

const PAGE = 50;

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const text = (answer: FormAnswer | undefined) => (answer === undefined ? "" : Array.isArray(answer) ? answer.join(", ") : String(answer));

interface ResponsesPanelProps {
  form: FormItem;
  editable: boolean;
  /** O total mudou (resposta apagada): actualiza o contador do separador. */
  onCountChange: (count: number) => void;
}

/** Respostas: resumo por pergunta ou tabela tipo folha de cálculo, e exportação para Excel ou CSV. */
function ResponsesPanel({ form, editable, onCountChange }: ResponsesPanelProps) {
  const { translations } = useLang();
  const t = translations.pages.Forms;
  const formatDate = useFormatDate();
  const [view, setView] = useState<"summary" | "table">("summary");
  const [summary, setSummary] = useState<{ total: number; summary: FieldSummary[] } | null>(null);
  const [rows, setRows] = useState<{ responses: FormResponseItem[]; total: number } | null>(null);
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState<"xlsx" | "csv" | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadSummary = useCallback(() => {
    formService.summary(form.id).then(setSummary, () => setSummary({ total: 0, summary: [] }));
  }, [form.id]);
  const loadRows = useCallback(() => {
    formService.responses(form.id, PAGE, page * PAGE).then(setRows, () => setRows({ responses: [], total: 0 }));
  }, [form.id, page]);

  useEffect(loadSummary, [loadSummary]);
  useEffect(() => {
    if (view === "table") loadRows();
  }, [view, loadRows]);

  async function exportAs(format: "xlsx" | "csv") {
    setExporting(format);
    try {
      const { blob, filename } = await formService.export(form.id, format);
      saveBlob(blob, filename ?? `respostas.${format}`);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.exportFailed));
    } finally {
      setExporting(null);
    }
  }

  async function remove(id: string) {
    setDeleting(id);
    try {
      await formService.deleteResponse(form.id, id);
      toast.success(t.responseDeleted);
      loadRows();
      loadSummary();
      if (rows) onCountChange(rows.total - 1);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.saveFailed));
    } finally {
      setDeleting(null);
    }
  }

  if (!summary) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (summary.total === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center">
        <Inbox className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
        <p className="font-medium">{t.noResponsesTitle}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t.noResponsesBody}</p>
      </div>
    );
  }

  const fields = form.fields;
  const pages = rows ? Math.max(1, Math.ceil(rows.total / PAGE)) : 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border bg-card p-1" role="tablist" aria-label={t.tabs.responses}>
          {(["summary", "table"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              onClick={() => setView(key)}
              className={cn(
                "h-8 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                view === key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}>
              {key === "summary" ? t.summary : t.table}
            </button>
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" disabled={exporting !== null}>
              {exporting ? <Spinner /> : <Download aria-hidden />}
              {t.export}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => exportAs("xlsx")}>{t.exportXlsx}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => exportAs("csv")}>{t.exportCsv}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {view === "summary" ? (
        <ul className="space-y-3">
          {fields.map((field, index) => {
            const s = summary.summary.find((x) => x.fieldId === field.id);
            if (!s) return null;
            return (
              <li key={field.id} className="rounded-xl border bg-card p-5">
                <p className="font-medium">{field.label.trim() || `${t.untitledQuestion} ${index + 1}`}</p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {t.answered.replace("{count}", String(s.answered)).replace("{total}", String(summary.total))}
                </p>
                <div className="mt-4">
                  {s.kind === "choice" ? (
                    <ul className="space-y-2.5">
                      {Object.entries(s.counts).map(([option, count]) => {
                        const pct = summary.total ? Math.round((count / summary.total) * 100) : 0;
                        return (
                          <li key={option} className="space-y-1">
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                              <span className="min-w-0 truncate">{option}</span>
                              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                                {count} · {pct}%
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : s.kind === "number" ? (
                    <div className="space-y-3">
                      {s.average !== null && (
                        <p className="text-2xl font-semibold tabular-nums">
                          {t.average.replace("{value}", s.average.toLocaleString(undefined, { maximumFractionDigits: 2 }))}
                        </p>
                      )}
                      {Object.keys(s.distribution).length > 0 && (
                        <ul className="flex items-end gap-2" aria-label={field.label}>
                          {Object.entries(s.distribution).map(([stars, count]) => {
                            const max = Math.max(1, ...Object.values(s.distribution));
                            return (
                              <li key={stars} className="flex flex-1 flex-col items-center gap-1">
                                <span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
                                <div className="flex h-20 w-full items-end rounded-md bg-muted">
                                  <div className="w-full rounded-md bg-brand" style={{ height: `${(count / max) * 100}%` }} />
                                </div>
                                <span className="flex items-center gap-0.5 text-xs">
                                  {stars}
                                  <Star className="size-3" aria-hidden />
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  ) : s.latest.length > 0 ? (
                    <>
                      <p className="mb-2 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.latest}</p>
                      <ul className="divide-y rounded-lg border bg-background">
                        {s.latest.map((value, i) => (
                          <li key={i} className="px-3 py-2 text-sm break-words">
                            {value}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : !rows ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-max border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th scope="col" className="sticky left-0 bg-muted/95 px-3 py-2.5 font-medium whitespace-nowrap">
                    {t.date}
                  </th>
                  {fields.map((field, i) => (
                    <th key={field.id} scope="col" className="max-w-64 px-3 py-2.5 font-medium">
                      <span className="line-clamp-2">{field.label.trim() || `${t.untitledQuestion} ${i + 1}`}</span>
                    </th>
                  ))}
                  {editable && <th scope="col" className="w-12" aria-label={t.deleteResponse} />}
                </tr>
              </thead>
              <tbody>
                {rows.responses.map((row) => (
                  <tr key={row.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="sticky left-0 bg-card px-3 py-2 font-mono text-xs whitespace-nowrap tabular-nums">{formatDate(row.createdAt, true)}</td>
                    {fields.map((field) => (
                      <td key={field.id} className="max-w-64 px-3 py-2 align-top">
                        <span className="line-clamp-3 break-words">{text(row.answers[field.id])}</span>
                      </td>
                    ))}
                    {editable && (
                      <td className="px-1 py-1 text-right">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t.deleteResponse}
                          disabled={deleting === row.id}
                          onClick={() => remove(row.id)}>
                          {deleting === row.id ? <Spinner /> : <Trash2 aria-hidden />}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft aria-hidden />
                {t.previous}
              </Button>
              <span className="font-mono text-xs tabular-nums">
                {page + 1} / {pages}
              </span>
              <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>
                {t.next}
                <ChevronRight aria-hidden />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { ResponsesPanel };
