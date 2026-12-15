import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "../ui";
import { Link, useLocation } from "react-router-dom";
import { useCanManage, useCanManagePlans, useLang, useOrganization } from "@/hooks";
import { BrandMark } from "../brandMark/brandMark";
import { BRAND_NAME } from "../brandMark/brand";
import { NAV_SECTIONS, isNavActive } from "./navSections";

function SidebarAppPrivate() {
  const location = useLocation();
  const { translations } = useLang();
  const { setOpenMobile } = useSidebar();
  const t = translations.components.SidebarAppPrivate;
  const isStaff = useCanManage();
  const isAdmin = useCanManagePlans();
  const { isCompany } = useOrganization();

  const sections = NAV_SECTIONS.filter((section) => !section.staffOnly || isStaff).map((section) => ({
    ...section,
    items: section.items.filter((item) => (!item.adminOnly || isAdmin) && (!item.companyOnly || isCompany)),
  }));

  return (
    <Sidebar collapsible="icon" variant="sidebar" className="fixed">
      <SidebarContent className="gap-0">
        <Link
          to="/"
          aria-label={BRAND_NAME}
          className="flex h-16 shrink-0 items-center px-4 md:h-[4.5rem] group-data-[collapsible=icon]:px-2">
          <BrandMark variant="full" className="text-lg group-data-[collapsible=icon]:hidden" />
          <BrandMark variant="mark" className="hidden group-data-[collapsible=icon]:inline-flex" />
        </Link>
        <nav aria-label={t.brand} className="flex-1 overflow-y-auto pb-16">
          {sections.map((section) => (
            <SidebarGroup key={section.key} className="py-1.5">
              <SidebarGroupLabel className="h-7 px-3 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
                {t.sections[section.key]}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {section.items.map((item) => {
                    const isActive = isNavActive(item, location.pathname);
                    const title = t.menu[item.key as keyof typeof t.menu];
                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={title}
                          className="relative h-10 gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:origin-center before:scale-y-0 before:rounded-full before:bg-foreground before:transition-transform before:duration-(--dur-base) before:ease-(--ease-out) hover:text-foreground active:scale-[.98] data-[active=true]:text-foreground data-[active=true]:before:scale-y-100 [&>svg]:size-[18px]">
                          <Link
                            to={item.url}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}>
                            <item.icon aria-hidden />
                            <span>{title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
        <div className="absolute bottom-4 right-3 hidden md:block">
          <SidebarTrigger />
        </div>
      </SidebarContent>
      <SidebarFooter className="px-4 pb-4 text-[0.6875rem] text-muted-foreground group-data-[collapsible=icon]:hidden">
        <p>
          Powered by{" "}
          <a href="https://expressers.ao" target="_blank" rel="noopener" className="font-semibold text-foreground hover:underline">
            Expressers
          </a>
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}

export { SidebarAppPrivate };
