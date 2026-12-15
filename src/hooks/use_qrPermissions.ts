import { useCallback } from "react";
import type { QrCode } from "@/service/api";
import { useLang } from "./use_Lang";
import { useOrganization } from "./use_organization";
import { useUserAccount } from "./userAccount";

/** Utilizador da sessão pelo token (o perfil guardado pode ainda não ter o id). */
function sessionUserId(): string | null {
  try {
    const token = localStorage.getItem("auth_token");
    const part = token?.split(".")[1];
    if (!part) return null;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: unknown };
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

/**
 * Conta empresa: quem pode alterar cada código QR e quem o criou.
 * Dono e administradores alteram todos; membros só os que criaram. Conta pessoal: tudo.
 */
function useQrPermissions() {
  const { organization, role, data } = useOrganization();
  const { state } = useUserAccount();
  const { translations } = useLang();
  const t = translations.components.CardQrcode;
  const me = state.user_id ?? sessionUserId();

  return useCallback(
    (qr: Pick<QrCode, "createdById" | "ownerId">) => {
      if (!organization) return { canModify: true, createdByLabel: null };
      const creator = qr.createdById ?? qr.ownerId ?? null;
      const mine = creator !== null && creator === me;
      const name = data?.members?.find((m) => m.userId === creator)?.name ?? null;
      return {
        canModify: role === "OWNER" || role === "ADMIN" || mine,
        createdByLabel: mine ? t.createdByYou : name ? t.createdBy.replace("{name}", name) : null,
      };
    },
    [organization, role, data, me, t],
  );
}

export { useQrPermissions };
