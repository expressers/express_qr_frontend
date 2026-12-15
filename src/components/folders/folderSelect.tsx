import { useId, useState } from "react";
import { FolderCog } from "lucide-react";

import { Button, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui";
import { FolderManager } from "./folderManager";
import { useLang } from "@/hooks";
import { useFolders } from "@/hooks/use_folders";
import { useProjects } from "@/hooks/use_projects";

const NONE = "__none";

interface FolderSelectProps {
  value: string | null;
  onChange: (id: string | null) => void;
}

/** Pasta do QR no formulário, com atalho para criar/gerir pastas. */
function FolderSelect({ value, onChange }: FolderSelectProps) {
  const { translations } = useLang();
  const t = translations.components.Folders;
  const { folders } = useFolders();
  const { projects } = useProjects();
  const tp = translations.pages.Projects;
  // Pastas agrupadas por projecto; as soltas primeiro, como antes.
  const loose = folders?.filter((f) => !f.projectId) ?? [];
  const groups = (projects ?? [])
    .map((project) => ({ project, items: folders?.filter((f) => f.projectId === project.id) ?? [] }))
    .filter((group) => group.items.length > 0);
  const id = useId();
  const [managing, setManaging] = useState(false);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm leading-none font-medium select-none">
        {t.label}
      </label>
      <div className="flex gap-2">
        <Select value={value ?? NONE} onValueChange={(next) => onChange(next === NONE ? null : next)}>
          <SelectTrigger id={id} className="w-full min-w-0 sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{t.none}</SelectItem>
            {groups.length > 0 ? (
              <>
                {loose.length > 0 && (
                  <SelectGroup>
                    <SelectLabel>{tp.loose}</SelectLabel>
                    {loose.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
                {groups.map(({ project, items }) => (
                  <SelectGroup key={project.id}>
                    <SelectLabel>{project.name}</SelectLabel>
                    {items.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </>
            ) : (
              folders?.map((folder) => (
                <SelectItem key={folder.id} value={folder.id}>
                  {folder.name}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={() => setManaging(true)} className="shrink-0">
          <FolderCog aria-hidden />
          <span className="max-sm:sr-only">{t.manage}</span>
        </Button>
      </div>
      <FolderManager
        open={managing}
        onOpenChange={setManaging}
        onCreated={(created) => onChange(created)}
        onDeleted={(deleted) => deleted === value && onChange(null)}
      />
    </div>
  );
}

export { FolderSelect };
