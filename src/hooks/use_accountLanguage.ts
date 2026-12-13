import { useCallback } from "react";
import { authService, userService, type UserMe } from "@/service/api";
import { CACHE } from "@/utils";
import { useLang } from "./use_Lang";

/**
 * Muda o idioma da interface e, com sessão iniciada, guarda-o na conta: os emails passam
 * a chegar no mesmo idioma.
 */
export function useAccountLanguage() {
  const { valueLang, setValueLang } = useLang();

  const changeLanguage = useCallback(
    (lang: "pt" | "en") => {
      setValueLang(lang);
      if (!authService.isAuthenticated()) return;
      const cached = CACHE.get<UserMe>("user_me", Number.MAX_SAFE_INTEGER);
      if (cached) CACHE.set("user_me", { ...cached, locale: lang });
      userService.updateProfile({ locale: lang }).catch(() => {
        // Sem rede: a escolha fica no navegador e volta a ser enviada na próxima mudança.
      });
    },
    [setValueLang],
  );

  return { language: valueLang === "en" ? ("en" as const) : ("pt" as const), changeLanguage };
}
