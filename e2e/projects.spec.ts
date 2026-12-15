import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, mockApi, ok, planWith, qr, qrListResponse } from "./fixtures/apiMock";

const paidPlan = () => ok({ plan: { ...planWith(true), features: { ...planWith(true).features, projects: true } } });
const freePlan = () => ok({ plan: { ...planWith(false), features: { ...planWith(false).features, projects: false } } });

const project = { id: "p-1", name: "Cartões de visita", folderCount: 2, qrCount: 3 };
const folders = [
  { id: "f-1", name: "Direcção", qrCount: 1, projectId: "p-1" },
  { id: "f-2", name: "Comercial", qrCount: 2, projectId: "p-1" },
  { id: "f-3", name: "Recepção", qrCount: 0, projectId: null },
];

test("plano pago: cria um projecto e vê as pastas dele", async ({ page }) => {
  await loginAs(page);
  const created: unknown[] = [];
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/plans/my-plan": paidPlan,
    "GET /api/projects": () => ok({ projects: [project] }),
    "GET /api/folders": () => ok({ folders }),
    "POST /api/projects": (route) => {
      created.push(route.request().postDataJSON());
      return ok({ project: { id: "p-2", name: "Eventos", folderCount: 0, qrCount: 0 } });
    },
  });
  await page.goto("/dashboard/projects");
  await expect(page.getByRole("link", { name: /Cartões de visita/ })).toContainText("2 pastas · 3 códigos QR");
  await page.getByLabel("Novo projecto").fill("Eventos");
  await page.getByRole("button", { name: "Criar projecto" }).click();
  await expect.poll(() => created).toEqual([{ name: "Eventos" }]);
  await expect(page.getByRole("link", { name: /Eventos/ })).toBeVisible();

  await page.getByRole("link", { name: /Cartões de visita/ }).click();
  await expect(page.getByRole("heading", { name: "Cartões de visita" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Direcção" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Comercial" })).toBeVisible();
  // A pasta solta não aparece na lista do projecto.
  await expect(page.getByRole("link", { name: "Recepção" })).toHaveCount(0);
});

test("ver códigos QR do projecto filtra a lista pelo projecto", async ({ page }) => {
  await loginAs(page);
  const urls: string[] = [];
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/plans/my-plan": paidPlan,
    "GET /api/projects": () => ok({ projects: [project] }),
    "GET /api/folders": () => ok({ folders }),
    "GET /api/qrcodes": (_route, url) => {
      urls.push(url.search);
      return qrListResponse([qr({ id: "q-1", title: "Ana", slug: "ana001", targetUrl: "https://a.test" })], url);
    },
  });
  await page.goto("/dashboard/projects/p-1");
  await page.getByRole("link", { name: "Ver códigos QR" }).click();
  await expect(page).toHaveURL(/project=p-1/);
  await expect.poll(() => urls.some((u) => u.includes("projectId=p-1"))).toBe(true);
  await expect(page.getByRole("combobox", { name: "Projecto" })).toContainText("Cartões de visita");
});

test("plano gratuito: a página explica que os projectos são dos planos pagos", async ({ page }) => {
  await loginAs(page);
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/plans/my-plan": freePlan,
    "GET /api/projects": () => ok({ projects: [] }),
    "GET /api/folders": () => ok({ folders: [] }),
  });
  await page.goto("/dashboard/projects");
  await expect(page.getByText("Projectos fazem parte dos planos pagos")).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar projecto" })).toHaveCount(0);
});
