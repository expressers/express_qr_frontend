import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components";
import { AuditPanel, UsersPanel } from "@/components/admin";
import { OverviewTiles } from "@/components/admin/overviewTiles";
import { CatalogPanel } from "@/components/admin/catalogPanel";
import { SubscriptionsPanel } from "@/components/admin/subscriptionsPanel";
import { useLang } from "@/hooks";

/** Gestão mínima para a equipa: utilizadores (plano, estado) e auditoria. */
function Admin() {
  const { translations } = useLang();
  const t = translations.pages.Admin;

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      <OverviewTiles />

      <Tabs defaultValue="clients" className="gap-6">
        <TabsList className="h-auto w-full flex-wrap justify-start sm:w-fit">
          <TabsTrigger value="clients" className="sm:min-w-28">{t.tabs.clients}</TabsTrigger>
          <TabsTrigger value="team" className="sm:min-w-28">{t.tabs.team}</TabsTrigger>
          <TabsTrigger value="subscriptions" className="sm:min-w-28">{t.tabs.subscriptions}</TabsTrigger>
          <TabsTrigger value="catalog" className="sm:min-w-32">{t.tabs.catalog}</TabsTrigger>
          <TabsTrigger value="audit" className="sm:min-w-32">{t.tabs.audit}</TabsTrigger>
        </TabsList>
        <TabsContent value="clients">
          <UsersPanel audience="clients" />
        </TabsContent>
        <TabsContent value="team">
          <UsersPanel key="team" audience="team" />
        </TabsContent>
        <TabsContent value="subscriptions">
          <SubscriptionsPanel />
        </TabsContent>
        <TabsContent value="catalog">
          <CatalogPanel />
        </TabsContent>
        <TabsContent value="audit">
          <AuditPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export { Admin };
