import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SITE_URL, metaFor, PAGE_META } from "./meta";
import { startAnalytics, trackPageView } from "@/utils/analytics";

function setMeta(selector: string, attr: "content" | "href", value: string) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

/** Actualiza título, descrição e endereço canónico a cada mudança de página. */
function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const known = pathname in PAGE_META || pathname.replace(/\/+$/, "") in PAGE_META;
    // Páginas privadas mantêm só o nome; não interessam aos motores de busca.
    const meta = metaFor(pathname);
    document.title = known ? meta.title : "ExpressQR";
    setMeta('meta[name="description"]', "content", meta.description);
    setMeta('meta[property="og:title"]', "content", meta.title);
    setMeta('meta[property="og:description"]', "content", meta.description);
    setMeta('meta[property="og:url"]', "content", `${SITE_URL}${pathname}`);
    setMeta('link[rel="canonical"]', "href", `${SITE_URL}${known ? pathname : "/"}`);
    startAnalytics();
    trackPageView(pathname);
  }, [pathname]);

  return null;
}

export { RouteMeta };
