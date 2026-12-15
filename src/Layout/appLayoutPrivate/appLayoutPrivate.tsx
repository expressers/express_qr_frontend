import React, { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { PENDING_INVITE_KEY } from "@/service/api";
import {
  MobileSidebar,
  SidebarProvider,
  SidebarAppPrivate,
  HeaderSidebar,
  LoadingPage,
} from "@/components";
import { useUserGetMe } from "@/hooks";

function AppLayoutPrivate() {
  // Mantém papel e permissões da conta actuais (menu Admin, guardas) em toda a área privada.
  useUserGetMe();
  const navigate = useNavigate();

  // Convite aberto antes de entrar ou de criar conta: volta a ele depois da sessão iniciada.
  useEffect(() => {
    const token = localStorage.getItem(PENDING_INVITE_KEY);
    if (token) navigate(`/invite/${token}`, { replace: true });
  }, [navigate]);

  return (
    <React.Fragment>
      <div className="min-h-dvh relative">
          <SidebarProvider>
            <SidebarAppPrivate />
            <main className="flex-1  md:pt-24 pt-[4.5rem] md:px-8 px-4 pb-[calc(var(--mobile-nav-h)+env(safe-area-inset-bottom)+2rem)] md:pb-8 w-full">
              <HeaderSidebar />
              <Outlet />
              <MobileSidebar />
            </main>
          </SidebarProvider>
        <LoadingPage />
      </div>
    </React.Fragment>
  );
}

export { AppLayoutPrivate };
