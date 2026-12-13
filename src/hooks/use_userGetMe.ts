import { useCallback, useEffect, useState } from "react";
import { userService, type UserMe } from "@/service/api";
import { CACHE } from "@/utils";
import { useUserAccount } from "./userAccount";
import { useLang } from "./use_Lang";

const CACHE_KEY = "user_me";
const CACHE_TTL = 2 * 60 * 60 * 1000;

export function useUserGetMe() {
  const [data, setData] = useState<UserMe | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  /** `true` quando a primeira tentativa (cache ou rede) terminou, com ou sem sucesso. */
  const [isSettled, setIsSettled] = useState(false);
  const { dispatch } = useUserAccount();
  const { valueLang, setValueLang } = useLang();

  const syncUser = useCallback(
    (userData: UserMe) => {
      dispatch({
        type: "UPDATE",
        payload: {
          user_id: userData.id,
          user_email: userData.email ?? null,
          user_name: `${userData.firstName ?? ""} ${userData.lastName ?? ""}`.trim() || null,
          user_phone: userData.phone ?? null,
          user_photo: userData.avatarUrl ?? null,
          user_role: userData.role ?? null,
          user_permissions: userData.permissions ?? null,
        },
      });
    },
    [dispatch],
  );

  const fetchUserMe = useCallback(
    async (force = false) => {
      if (!force) {
        const cached = CACHE.get<UserMe>(CACHE_KEY, CACHE_TTL);
        if (cached) {
          setData(cached);
          syncUser(cached);
          setIsSettled(true);
          return;
        }
      }

      try {
        setIsLoading(true);
        const user = await userService.getUserMe();
        setData(user);
        CACHE.set(CACHE_KEY, user);
        syncUser(user);
        // Depois de entrar, a interface segue o idioma guardado na conta.
        if ((user.locale === "en" || user.locale === "pt") && user.locale !== valueLang) setValueLang(user.locale);
      } catch {
        // 401 já é tratado no apiClient; outros erros deixam os dados em cache.
      } finally {
        setIsLoading(false);
        setIsSettled(true);
      }
    },
    [syncUser, valueLang, setValueLang],
  );

  useEffect(() => {
    fetchUserMe();
  }, [fetchUserMe]);

  return { data, isLoading, isSettled, refreshGetMe: () => fetchUserMe(true) };
}
