import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, mockApi, ok, qr, qrListResponse } from "./fixtures/apiMock";

const member = (userId: string, name: string, role: "OWNER" | "ADMIN" | "MEMBER") => ({
  id: `m-${userId}`,
  userId,
  role,
  email: `${userId}@empresa.test`,
  name,
  joinedAt: "2026-12-01T10:00:00.000Z",
  lastLoginAt: null,
});

const companyAs = (role: "OWNER" | "MEMBER") =>
  ok({
    organization: { id: "org-1", name: "Padaria Kianda", ownerId: role === "OWNER" ? "user-1" : "user-2" },
    role,
    plan: "BUSINESS",
    seats: { max: 10, used: 2, members: 2, pending: 0 },
    members:
      role === "OWNER"
        ? [member("user-1", "Dona Kianda", "OWNER"), member("user-3", "Mário Membro", "MEMBER")]
        : [member("user-2", "Dona Kianda", "OWNER"), member("user-1", "Mário Membro", "MEMBER")],
    invites: [],
  });

test("registo: a opção Empresa pede o nome da empresa e envia o tipo de conta", async ({ page }) => {
  const sent: Record<string, unknown>[] = [];
  await mockApi(page, {
    "POST /api/users": (route) => {
      sent.push(route.request().postDataJSON());
      return ok({ user: { id: "u-9", email: "nova@empresa.test" } });
    },
  });
  await page.goto("/auth/signup?type=business");
  await expect(page.getByRole("radio", { name: /Empresa/ })).toBeChecked();
  await page.getByLabel("Primeiro Nome").fill("Nova");
  await page.getByLabel("Último Nome").fill("Dona");
  await page.getByLabel("Email").fill("nova@empresa.test");
  await page.getByLabel("Senha", { exact: true }).fill("Senha#2026a");
  await page.getByLabel("Confirmar Senha").fill("Senha#2026a");
  await page.getByRole("button", { name: "Criar Conta" }).click();
  await expect(page.getByText("Indique o nome da empresa.")).toBeVisible();
  expect(sent).toHaveLength(0);

  await page.getByLabel("Nome da empresa").fill("Padaria Nova");
  await page.getByRole("button", { name: "Criar Conta" }).click();
  await expect.poll(() => sent[0]).toMatchObject({ accountType: "BUSINESS", companyName: "Padaria Nova" });
});

test("a dona convida um membro pela página Empresa", async ({ page }) => {
  await loginAs(page);
  const invites: unknown[] = [];
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/organization": () => companyAs("OWNER"),
    "POST /api/organization/invites": (route) => {
      invites.push(route.request().postDataJSON());
      return ok({ invite: { id: "inv-1", email: "novo@empresa.test", role: "ADMIN", expiresAt: "2026-12-22T10:00:00.000Z", createdAt: "2026-12-15T10:00:00.000Z" } });
    },
  });
  await page.goto("/dashboard/company");
  await expect(page.getByRole("heading", { name: "Padaria Kianda" })).toBeVisible();
  await expect(page.getByText("Mário Membro")).toBeVisible();
  await page.getByLabel("Email").fill("novo@empresa.test");
  await page.getByRole("radio", { name: "Administrador" }).click();
  await page.getByRole("button", { name: "Enviar convite" }).click();
  await expect.poll(() => invites).toEqual([{ email: "novo@empresa.test", role: "ADMIN" }]);
});

test("um membro não altera o código QR de outro membro", async ({ page }) => {
  await loginAs(page);
  const others = { ...qr({ id: "qr-1", title: "Menu da padaria", slug: "menu01", targetUrl: "https://a.test" }), ownerId: "user-2", createdById: "user-2" };
  const mine = { ...qr({ id: "qr-2", title: "Wi-Fi da loja", slug: "wifi02", targetUrl: "https://b.test" }), ownerId: "user-2", createdById: "user-1" };
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/organization": () => companyAs("MEMBER"),
    "GET /api/qrcodes": (_route, url) => qrListResponse([others, mine], url),
  });
  await page.goto("/dashboard/my-qrcodes");
  const row = page.locator("li", { hasText: "Menu da padaria" });
  await expect(row.getByText("Criado por Dona Kianda")).toBeVisible();
  await expect(page.locator("li", { hasText: "Wi-Fi da loja" }).getByText("Criado por si")).toBeVisible();
  await row.getByRole("button", { name: "Editar" }).click();
  await expect(page.getByRole("alertdialog").getByRole("heading", { name: "Este código QR é de outro membro" })).toBeVisible();
});

test("a página do convite mostra a empresa e guarda o convite para depois de entrar", async ({ page }) => {
  const token = "a".repeat(64);
  await mockApi(page, {
    [`GET /api/organization/invites/${token}`]: () =>
      ok({ invite: { organizationName: "Padaria Kianda", email: "mario@empresa.test", role: "MEMBER", expiresAt: "2026-12-22T10:00:00.000Z" } }),
  });
  await page.goto(`/invite/${token}`);
  await expect(page.getByRole("heading", { name: "Junte-se à Padaria Kianda" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("expressqr.pendingInvite"))).toBe("a".repeat(64));
});
