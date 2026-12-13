import { useRef, useState } from "react";
import { toast } from "sonner";
import { Camera } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useLang, useUserAccount } from "@/hooks";
import { userService } from "@/service/api";
import { CACHE, getErrorMessage } from "@/utils";

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/**
 * Foto de perfil: escolhe um ficheiro (≤ 2 MB), envia-o em bruto e o servidor devolve o
 * URL da versão optimizada (WebP 256×256). A imagem antiga sai da cache pelo novo `?v=`.
 */
function AvatarUpload({ initials, name }: { initials: string; name: string }) {
  const { translations } = useLang();
  const t = translations.pages.Settings.avatar;
  const { state, dispatch } = useUserAccount();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const setPhoto = (url: string | null) => {
    dispatch({ type: "UPDATE", payload: { user_photo: url } });
    CACHE.clear("user_me");
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) return void toast.error(t.badType);
    if (file.size > MAX_BYTES) return void toast.error(t.tooBig);
    setBusy(true);
    try {
      const { avatarUrl } = await userService.uploadAvatar(file);
      setPhoto(avatarUrl);
      toast.success(t.saved);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.error));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    try {
      await userService.removeAvatar();
      setPhoto(null);
      toast.success(t.removed);
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={state.user_photo ? t.change : t.add}
        className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-wait">
        <Avatar className="size-16 ring-1 ring-border ring-offset-2 ring-offset-card">
          <AvatarImage src={state.user_photo ?? ""} alt={name} className="object-cover" />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity duration-(--dur-fast) group-hover:opacity-100 group-focus-visible:opacity-100">
          {busy ? <Spinner className="size-5" /> : <Camera className="size-5" />}
        </span>
      </button>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
            {state.user_photo ? t.change : t.add}
          </Button>
          {state.user_photo && (
            <Button type="button" size="sm" variant="ghost" onClick={onRemove} disabled={busy}>
              {t.remove}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{t.hint}</p>
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => onFile(event.target.files?.[0])}
      />
    </div>
  );
}

export { AvatarUpload };
