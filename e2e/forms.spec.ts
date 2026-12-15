import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, mockApi, ok, planWith } from "./fixtures/apiMock";

const paidPlan = () => ok({ plan: { ...planWith(true), features: { ...planWith(true).features, forms: true } } });
const freePlan = () => ok({ plan: { ...planWith(false), features: { ...planWith(false).features, forms: false } } });

const form = {
  id: "form-1",
  title: "Inscrição",
  description: null,
  fields: [{ id: "nome01", type: "SHORT_TEXT", label: "Nome", required: true }],
  settings: { notifyOwner: false },
  slug: "abcdEFGH12",
  url: "http://127.0.0.1:4391/f/abcdEFGH12",
  isAccepting: true,
  folderId: null,
  createdById: "user-1",
  ownerId: "user-1",
  qrCode: null,
  responseCount: 0,
  createdAt: "2026-12-15T10:00:00.000Z",
  updatedAt: "2026-12-15T10:00:00.000Z",
};

test("plano gratuito: a página explica que os formulários são do Pro, Premium e Empresa", async ({ page }) => {
  await loginAs(page);
  await mockApi(page, { ...defaultAuthedRoutes, "GET /api/plans/my-plan": freePlan, "GET /api/forms": () => ok({ forms: [] }) });
  await page.goto("/dashboard/forms");
  await expect(page.getByText("Formulários fazem parte dos planos Pro, Premium e Empresa")).toBeVisible();
  await expect(page.getByRole("button", { name: "Novo formulário" })).toHaveCount(0);
});

test("o editor guarda sozinho as perguntas novas", async ({ page }) => {
  await loginAs(page);
  const patches: Array<Record<string, unknown>> = [];
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/plans/my-plan": paidPlan,
    "GET /api/forms/form-1": () => ok({ form }),
    "PATCH /api/forms/form-1": (route) => {
      const body = route.request().postDataJSON();
      patches.push(body);
      return ok({ form: { ...form, ...body } });
    },
  });
  await page.goto("/dashboard/forms/form-1");
  await page.getByLabel("Título do formulário").fill("Inscrição no workshop");
  await page.getByRole("button", { name: "Adicionar pergunta" }).last().click();
  await page.keyboard.type("Que sessão prefere?");
  await expect.poll(() => patches.at(-1)).toMatchObject({
    title: "Inscrição no workshop",
    fields: [{ label: "Nome" }, { type: "SINGLE_CHOICE", label: "Que sessão prefere?", options: ["Opção 1"] }],
  });
  await expect(page.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();
});

test("página pública: pede as obrigatórias e agradece no fim", async ({ page }) => {
  const sent: unknown[] = [];
  await mockApi(page, {
    "GET /api/public/forms/abcdEFGH12": () =>
      ok({ form: { title: "Inscrição", description: null, fields: form.fields, isAccepting: true, confirmationMessage: "Até já!", redirectUrl: null } }),
    "POST /api/public/forms/abcdEFGH12/responses": (route) => {
      sent.push(route.request().postDataJSON());
      return ok({ ok: true });
    },
  });
  await page.goto("/f/abcdEFGH12");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Obrigatória", { exact: true })).toBeVisible();
  expect(sent).toHaveLength(0);
  await page.getByLabel(/Nome/).fill("Ana");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Até já!")).toBeVisible();
  expect(sent).toEqual([{ answers: { nome01: "Ana" }, website: "" }]);
});
