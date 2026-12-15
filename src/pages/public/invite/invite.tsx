import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
import { BrandMark, Button, Spinner } from "@/components";
import { Notice } from "@/components/notice";
import { useLang, useOrganization } from "@/hooks";
import { authService, organizationService, PENDING_INVITE_KEY, type InvitePreview } from "@/service/api";
import { getErrorMessage } from "@/utils";

/** Aceitar um convite para uma conta empresa (com ou sem sessão iniciada). */
function Invite() {
  const { token = "" } = useParams<{ token: string }>();
  const { translations } = useLang();
  const t = translations.pages.Invite;
  const navigate = useNavigate();
  const { refresh } = useOrganization();
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "invalid">("loading");
  const [accepting, setAccepting] = useState(false);
  const signedIn = authService.isAuthenticated();

  useEffect(() => {
    let cancelled = false;
    organizationService
      .previewInvite(token)
      .then((data) => {
        if (cancelled) return;
        setInvite(data);
        setState("ready");
        // Sem sessão: guarda o convite para voltar aqui depois de entrar ou criar conta.
        if (!authService.isAuthenticated()) localStorage.setItem(PENDING_INVITE_KEY, token);
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem(PENDING_INVITE_KEY);
        setState("invalid");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function accept() {
    try {
      setAccepting(true);
      const result = await organizationService.acceptInvite(token);
      localStorage.removeItem(PENDING_INVITE_KEY);
      toast.success(t.joined.replace("{company}", result.organizationName));
      refresh();
      navigate("/dashboard/company", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, translations.errors, t.error));
    } finally {
      setAccepting(false);
    }
  }

  const role = invite ? t.roles[invite.role] : "";

  return (
    <main className="flex min-h-dvh flex-col bg-background px-6 py-8">
      <Link to="/" aria-label="ExpressQR" className="w-fit">
        <BrandMark />
      </Link>
      <div className="flex flex-1 flex-col justify-center pb-16">
        <div className="mx-auto w-full max-w-md space-y-6">
          {state === "loading" && (
            <div role="status" className="flex items-center gap-3 text-muted-foreground">
              <Spinner /> {t.loading}
            </div>
          )}
          {state === "invalid" && (
            <Notice tone="error" title={t.invalidTitle} action={<Button asChild><Link to="/">{t.home}</Link></Button>}>
              {t.invalidBody}
            </Notice>
          )}
          {state === "ready" && invite && (
            <>
              <span className="grid size-12 place-items-center rounded-xl border bg-card">
                <Building2 className="size-6" aria-hidden />
              </span>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-[-0.02em] text-balance">
                  {t.title.replace("{company}", invite.organizationName)}
                </h1>
                <p className="text-muted-foreground text-pretty">
                  {t.body.replace("{role}", role).replace("{email}", invite.email)}
                </p>
              </div>
              {signedIn ? (
                <Button size="lg" onClick={accept} disabled={accepting} className="w-full sm:w-auto">
                  {accepting && <Spinner />}
                  {t.accept.replace("{company}", invite.organizationName)}
                </Button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">{t.needAccount.replace("{email}", invite.email)}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="lg" asChild>
                      <Link to="/auth/signup">{t.signup}</Link>
                    </Button>
                    <Button size="lg" variant="outline" asChild>
                      <Link to="/auth/signin">{t.signin}</Link>
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export { Invite };
