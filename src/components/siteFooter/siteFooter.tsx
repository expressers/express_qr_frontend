import { Link } from "react-router-dom";
import { useLang } from "@/hooks";
import { cn } from "@/lib/utils";

/** Rodapé discreto: ligações legais e "Powered by Expressers". */
function SiteFooter({ className }: { className?: string }) {
  const { translations } = useLang();
  const t = translations.components.SiteFooter;
  const year = new Date().getFullYear();

  return (
    <footer className={cn("border-t border-border/60 px-4 py-6 text-xs text-muted-foreground sm:px-8", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} ExpressQR ·{" "}
          {t.poweredBy}{" "}
          <a
            href="https://expressers.ao"
            target="_blank"
            rel="noopener"
            className="font-semibold text-foreground underline-offset-4 hover:underline">
            Expressers
          </a>
        </p>
        <nav aria-label={t.legal} className="flex gap-4">
          <Link to="/privacidade" className="underline-offset-4 hover:text-foreground hover:underline">
            {t.privacy}
          </Link>
          <Link to="/termos" className="underline-offset-4 hover:text-foreground hover:underline">
            {t.terms}
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export { SiteFooter };
