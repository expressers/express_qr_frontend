import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, meRoute, mockApi, ok, qr, qrListResponse } from "./fixtures/apiMock";

test("a locked QR code shows a Locked badge and every action except delete explains why", async ({ page }) => {
  await loginAs(page);
  const free = qr({ id: "qr-1", title: "Primeiro", slug: "first1", targetUrl: "https://a.test" });
  const locked = { ...qr({ id: "qr-2", title: "Excedente", slug: "extra2", targetUrl: "https://b.test" }), locked: true, imageUrl: null };
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/qrcodes": (_route, url) => qrListResponse([free, locked], url),
    "GET /api/qrcodes/qr-2": () => ok({ qrcode: locked }),
  });

  await page.goto("/dashboard/my-qrcodes");
  const row = page.locator("li", { hasText: "Excedente" });
  await expect(row.getByText("Bloqueado")).toBeVisible();
  await expect(page.locator("li", { hasText: "Primeiro" }).getByText("Bloqueado")).toHaveCount(0);

  await row.getByRole("button", { name: "Editar" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("heading", { name: "Código QR bloqueado" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Ver planos" })).toBeVisible();
  await page.screenshot({ path: "test-results/locked-dialog.png" });
  await dialog.getByRole("button", { name: "Fechar" }).click();

  await row.getByRole("button", { name: "Transferir" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/dashboard/qrcode-edit/qr-2");
  await expect(page.getByText("Código QR bloqueado")).toBeVisible();
});

test("scanning a locked dynamic code shows 'Código QR desactivado' with a link to plans", async ({ page }) => {
  await mockApi(page, {
    "GET /r/extra2": () => ({
      status: 423,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ success: false, error: { code: "QR_LOCKED" } }),
    }),
  });
  await page.goto("/r/extra2");
  await expect(page.getByRole("heading", { name: "Código QR desactivado" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver planos" })).toBeVisible();
  await page.screenshot({ path: "test-results/locked-redirect.png" });
});

test("staff can give a 7 day free trial from the change plan dialog", async ({ page }) => {
  await loginAs(page);
  const sent: unknown[] = [];
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/account/me": meRoute("STAFF"),
    "GET /api/admin/users": () =>
      ok({
        users: [{ id: "u-1", email: "ana@test.local", displayName: "Ana", role: "USER", status: "ACTIVE", plan: "FREE" }],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      }),
    "PATCH /api/admin/users/u-1/plan": (route) => {
      sent.push(route.request().postDataJSON());
      return ok({ plan: "PREMIUM", isTrial: true });
    },
  });

  await page.goto("/dashboard/admin/clients");
  await page.getByRole("button", { name: "Acções para ana@test.local" }).click();
  await page.getByRole("menuitem", { name: "Alterar plano" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "Premium" }).click();
  await page.screenshot({ path: "test-results/trial-dialog.png" });
  await dialog.getByRole("button", { name: "Oferecer 7 dias de Premium" }).click();
  await expect.poll(() => sent).toEqual([{ plan: "PREMIUM", trial: true }]);
});
