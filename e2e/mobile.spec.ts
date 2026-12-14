import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, meRoute, mockApi, ok } from "./fixtures/apiMock";

test.use({ viewport: { width: 375, height: 812 } });

test("landing has no horizontal scroll at 375px", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("generator form is usable and its controls are at least 44px tall", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("textbox").first();
  await expect(input).toBeVisible();
  await input.fill("https://example.com");
  const button = page.getByRole("button", { name: /gerar|generate/i }).first();
  const box = await button.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("dashboard has no horizontal scroll and a mobile navigation trigger", async ({ page }) => {
  await loginAs(page);
  await mockApi(page, defaultAuthedRoutes);
  await page.goto("/dashboard");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByRole("button", { name: /menu|sidebar|navega/i }).first()).toBeVisible();
});

// Mede sem a rede de segurança do body (overflow-x: clip), para apanhar a causa real.
const realOverflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    document.body.style.overflowX = "visible";
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });

test("admin overview, with long shortcut texts, fits a 320px phone and the header avatar stays visible", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await loginAs(page);
  await mockApi(page, {
    ...defaultAuthedRoutes,
    "GET /api/account/me": meRoute("ADMIN"),
    "GET /api/admin/overview": () =>
      ok({
        users: { total: 2, newLast30Days: 2 },
        plans: { effective: { PRO: 1, PREMIUM: 0 }, paying: { PRO: 0, PREMIUM: 0 }, trials: { PRO: 1, PREMIUM: 0 } },
        revenue: { currency: "AOA", monthlyEstimate: 0 },
        qrCodes: { total: 3, byType: { STATIC: 2, DYNAMIC: 1 } },
        scans: { total: 10, last7Days: 4 },
      }),
  });
  await page.goto("/dashboard/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Resumo" })).toBeVisible();
  expect(await realOverflow(page)).toBeLessThanOrEqual(0);
  const header = page.locator("header").first();
  const right = await header.evaluate((h) => Math.max(...Array.from(h.querySelectorAll("*")).map((e) => e.getBoundingClientRect().right)));
  expect(right).toBeLessThanOrEqual(320);
});
