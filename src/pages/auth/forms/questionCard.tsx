import { useEffect, useRef } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Calendar,
  ChevronDown,
  CircleDot,
  Copy,
  Hash,
  ListChecks,
  Mail,
  Phone,
  Plus,
  Square,
  Star,
  Text,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@/components";
import { useLang } from "@/hooks";
import { CHOICE_TYPES, FORM_FIELD_TYPES, type FormField, type FormFieldType } from "@/service/api";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<FormFieldType, LucideIcon> = {
  SHORT_TEXT: Text,
  PARAGRAPH: AlignLeft,
  EMAIL: Mail,
  PHONE: Phone,
  NUMBER: Hash,
  DATE: Calendar,
  SINGLE_CHOICE: CircleDot,
  MULTIPLE_CHOICE: ListChecks,
  DROPDOWN: ChevronDown,
  RATING: Star,
};

const MAX_OPTIONS = 50;

interface QuestionCardProps {
  field: FormField;
  index: number;
  total: number;
  active: boolean;
  editable: boolean;
  onActivate: () => void;
  onChange: (field: FormField) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
  onAddBelow: () => void;
}

/** Marca à esquerda de cada opção: círculo (escolha única), quadrado (caixas) ou número (lista). */
function OptionMark({ type, index }: { type: FormFieldType; index: number }) {
  if (type === "DROPDOWN") return <span className="w-5 shrink-0 text-right font-mono text-xs text-muted-foreground">{index + 1}.</span>;
  return type === "MULTIPLE_CHOICE" ? (
    <Square className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />
  ) : (
    <span className="size-4.5 shrink-0 rounded-full border-2 border-muted-foreground/60" aria-hidden />
  );
}

/** Uma pergunta, como um cartão do Google Forms: compacta quando fechada, com todos os controlos quando activa. */
function QuestionCard({ field, index, total, active, editable, onActivate, onChange, onDuplicate, onDelete, onMove, onAddBelow }: QuestionCardProps) {
  const { translations } = useLang();
  const t = translations.pages.Forms;
  const isChoice = CHOICE_TYPES.includes(field.type);
  const focusOption = useRef<number | null>(null);
  const optionRefs = useRef<Array<HTMLInputElement | null>>([]);
  const labelRef = useRef<HTMLInputElement>(null);

  // Ao abrir uma pergunta nova (sem título), o cursor vai para o título, como no Google Forms.
  useEffect(() => {
    if (active && editable && !field.label) labelRef.current?.focus();
    // Só quando a pergunta passa a activa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (focusOption.current !== null) {
      optionRefs.current[focusOption.current]?.focus();
      focusOption.current = null;
    }
  });

  const set = (changes: Partial<FormField>) => onChange({ ...field, ...changes });

  function changeType(type: FormFieldType) {
    const next: FormField = { ...field, type };
    if (CHOICE_TYPES.includes(type) && !next.options?.length) next.options = [t.option.replace("{n}", "1")];
    if (!CHOICE_TYPES.includes(type)) delete next.options;
    if (type === "RATING") next.max = field.max ?? 5;
    else delete next.max;
    onChange(next);
  }

  function setOption(i: number, value: string) {
    const options = [...(field.options ?? [])];
    options[i] = value;
    set({ options });
  }

  function addOption(after?: number) {
    const options = [...(field.options ?? [])];
    if (options.length >= MAX_OPTIONS) return;
    const at = after === undefined ? options.length : after + 1;
    options.splice(at, 0, t.option.replace("{n}", String(options.length + 1)));
    focusOption.current = at;
    set({ options });
  }

  function removeOption(i: number) {
    const options = (field.options ?? []).filter((_, n) => n !== i);
    set({ options: options.length ? options : [t.option.replace("{n}", "1")] });
  }

  const title = field.label.trim() || t.untitledQuestion;

  // Pergunta fechada: só a pré-visualização; um clique abre-a.
  if (!active || !editable) {
    return (
      <button
        type="button"
        onClick={onActivate}
        disabled={!editable && !active}
        aria-label={`${index + 1}. ${title}`}
        className="block w-full rounded-xl border bg-card p-5 text-left transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:hover:border-border">
        <p className="text-sm font-medium">
          {title}
          {field.required && <span className="ml-1 text-destructive" aria-label={t.requiredMark}>*</span>}
        </p>
        {field.description && <p className="mt-1 text-xs text-muted-foreground">{field.description}</p>}
        <div className="mt-4" aria-hidden>
          {isChoice ? (
            <ul className="space-y-2.5">
              {(field.options ?? []).slice(0, 6).map((option, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-muted-foreground">
                  <OptionMark type={field.type} index={i} />
                  <span className="truncate">{option}</span>
                </li>
              ))}
              {(field.options?.length ?? 0) > 6 && <li className="pl-8 text-xs text-muted-foreground">+{(field.options?.length ?? 0) - 6}</li>}
            </ul>
          ) : field.type === "RATING" ? (
            <div className="flex gap-1.5 text-muted-foreground">
              {Array.from({ length: field.max ?? 5 }, (_, i) => (
                <Star key={i} className="size-5" />
              ))}
            </div>
          ) : (
            <p
              className={cn(
                "border-b border-dashed pb-1.5 text-sm text-muted-foreground",
                field.type === "PARAGRAPH" ? "w-full" : "w-full max-w-xs",
              )}>
              {t.previews[field.type as keyof typeof t.previews]}
            </p>
          )}
        </div>
      </button>
    );
  }

  const TypeIcon = TYPE_ICONS[field.type];

  return (
    <section
      aria-label={`${index + 1}. ${title}`}
      className="relative rounded-xl border bg-card p-5 shadow-sm before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-r-full before:bg-brand">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1 space-y-2">
          <label htmlFor={`q-${field.id}`} className="sr-only">
            {t.questionPlaceholder}
          </label>
          <Input
            id={`q-${field.id}`}
            ref={labelRef}
            value={field.label}
            maxLength={300}
            placeholder={t.questionPlaceholder}
            autoComplete="off"
            className="h-12 bg-muted/40 text-base font-medium"
            onChange={(event) => set({ label: event.target.value })}
          />
          <label htmlFor={`qd-${field.id}`} className="sr-only">
            {t.questionDescription}
          </label>
          <Input
            id={`qd-${field.id}`}
            value={field.description ?? ""}
            maxLength={1000}
            placeholder={t.questionDescription}
            autoComplete="off"
            className="h-9 border-transparent px-3 text-sm shadow-none hover:border-input focus-visible:border-input"
            onChange={(event) => set({ description: event.target.value || undefined })}
          />
        </div>
        <Select value={field.type} onValueChange={(value) => changeType(value as FormFieldType)}>
          <SelectTrigger aria-label={t.type} className="h-12 w-full sm:w-56">
            <SelectValue>
              <span className="flex items-center gap-2">
                <TypeIcon className="size-4" aria-hidden />
                {t.types[field.type]}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {FORM_FIELD_TYPES.map((type) => {
              const Icon = TYPE_ICONS[type];
              return (
                <SelectItem key={type} value={type}>
                  <Icon className="size-4" aria-hidden />
                  {t.types[type]}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4">
        {isChoice ? (
          <ul className="space-y-1">
            {(field.options ?? []).map((option, i) => (
              <li key={i} className="flex items-center gap-3">
                <OptionMark type={field.type} index={i} />
                <label htmlFor={`o-${field.id}-${i}`} className="sr-only">
                  {t.option.replace("{n}", String(i + 1))}
                </label>
                <Input
                  id={`o-${field.id}-${i}`}
                  ref={(el) => {
                    optionRefs.current[i] = el;
                  }}
                  value={option}
                  maxLength={200}
                  autoComplete="off"
                  className="h-10 border-transparent shadow-none hover:border-input focus-visible:border-input"
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setOption(i, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addOption(i);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${t.removeOption}: ${option}`}
                  onClick={() => removeOption(i)}
                  className={cn((field.options?.length ?? 0) <= 1 && "invisible")}>
                  <X aria-hidden />
                </Button>
              </li>
            ))}
            {(field.options?.length ?? 0) < MAX_OPTIONS && (
              <li className="flex items-center gap-3">
                <OptionMark type={field.type} index={field.options?.length ?? 0} />
                <button
                  type="button"
                  onClick={() => addOption()}
                  className="h-10 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  {t.addOption}
                </button>
              </li>
            )}
          </ul>
        ) : field.type === "RATING" ? (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-1.5 text-muted-foreground" aria-hidden>
              {Array.from({ length: field.max ?? 5 }, (_, i) => (
                <Star key={i} className="size-6" />
              ))}
            </div>
            <Select value={String(field.max ?? 5)} onValueChange={(value) => set({ max: Number(value) })}>
              <SelectTrigger aria-label={t.types.RATING} className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {t.stars.replace("{n}", String(n))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <p
            aria-hidden
            className={cn(
              "border-b border-dashed pb-1.5 text-sm text-muted-foreground",
              field.type === "PARAGRAPH" ? "w-full" : "w-full max-w-xs",
            )}>
            {t.previews[field.type as keyof typeof t.previews]}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-1 border-t pt-3">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.moveUp} disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUp aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.moveDown} disabled={index === total - 1} onClick={() => onMove(1)}>
          <ArrowDown aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.duplicate} onClick={onDuplicate}>
          <Copy aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.delete} onClick={onDelete}>
          <Trash2 aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t.addQuestion} onClick={onAddBelow}>
          <Plus aria-hidden />
        </Button>
        <span className="mx-2 h-6 w-px bg-border" aria-hidden />
        <label htmlFor={`req-${field.id}`} className="text-sm select-none">
          {t.required}
        </label>
        <Switch id={`req-${field.id}`} checked={field.required} onCheckedChange={(required) => set({ required })} className="ml-2" />
      </div>
    </section>
  );
}

export { QuestionCard };
