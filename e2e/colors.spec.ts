import { test, expect } from "@playwright/test";
import { defaultAuthedRoutes, loginAs, meRoute, mockApi, myPlanRoute, ok, qr } from "./fixtures/apiMock";

test.describe("QR design", () => {
  test("colours and logo are locked on Free with the upgrade message", async ({ page }) => {
    await loginAs(page);
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(false),
    });

    await page.goto("/dashboard/qrcode-generator");
    await page.getByRole("tab", { name: "Cor" }).click();
    const section = page.getByRole("group", { name: "Cor" });
    await expect(section.getByText("Disponível nos planos Pro e Premium")).toBeVisible();
    await expect(section.getByRole("link", { name: "Pedir upgrade" })).toHaveAttribute("href", "/subscriber");
    await expect(section.getByLabel("Frente", { exact: true })).toBeDisabled();

    await page.getByRole("tab", { name: "Logótipo" }).click();
    await expect(page.getByRole("button", { name: "Carregar logótipo" })).toBeDisabled();
  });

  test("on Pro: live contrast check blocks low contrast, preview is real, design is sent", async ({ page }) => {
    await loginAs(page);
    let created: Record<string, unknown> | null = null;
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(true),
      "POST /api/qrcodes": (route) => {
        created = route.request().postDataJSON();
        return ok(qr({ id: "qr-new", type: "STATIC", staticContent: "https://example.org", design: created?.design }), 201);
      },
    });

    await page.goto("/dashboard/qrcode-generator");
    await page.getByLabel("Endereço").fill("https://example.org");
    await page.getByLabel("Título").fill("Cartaz");
    const preview = page.getByRole("region", { name: "Pré-visualização" }).locator("img").first();
    await expect(preview).toHaveAttribute("src", /^data:image\/svg\+xml/);
    const before = await preview.getAttribute("src");

    await page.getByRole("tab", { name: "Cor" }).click();
    const front = page.getByRole("group", { name: "Cor" }).getByLabel("Frente", { exact: true });
    await expect(front).toBeEnabled();

    // Low contrast (#777777 on white = 4.48:1) is flagged and blocks saving.
    await front.fill("#777777");
    await expect(page.getByText(/não contrasta o suficiente/)).toBeVisible();
    const submit = page.getByRole("button", { name: "Gerar código QR" });
    await expect(submit).toBeDisabled();

    await front.fill("#112233");
    await expect(page.getByText(/não contrasta o suficiente/)).toHaveCount(0);
    await expect(preview).not.toHaveAttribute("src", before ?? "");
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect.poll(() => created?.design).toEqual({ dark: "#112233", light: "#FFFFFF" });
    expect(created).toMatchObject({ contentType: "URL", content: { url: "https://example.org" }, type: "STATIC" });
  });

  test("on Free shapes and frame are sent without colours", async ({ page }) => {
    await loginAs(page);
    let created: Record<string, unknown> | null = null;
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(false),
      "POST /api/qrcodes": (route) => {
        created = route.request().postDataJSON();
        return ok(qr({ id: "qr-new", type: "STATIC" }), 201);
      },
    });

    await page.goto("/dashboard/qrcode-generator");
    await page.getByLabel("Endereço").fill("https://example.org");
    await page.getByLabel("Título").fill("Cartaz");
    await page.getByRole("radio", { name: "Pontos" }).click();
    await page.getByRole("tab", { name: "Moldura" }).click();
    await page.getByRole("radio", { name: "Faixa em baixo" }).click();
    await page.getByRole("button", { name: "Gerar código QR" }).click();

    await expect.poll(() => created).not.toBeNull();
    expect(created?.design).toEqual({
      dark: "#000000",
      light: "#FFFFFF",
      dotStyle: "dots",
      frame: { style: "bottom", text: "LEIA-ME", color: "#000000", textColor: "#FFFFFF" },
    });
  });

  test("on Free with nothing changed the request carries no design", async ({ page }) => {
    await loginAs(page);
    let created: Record<string, unknown> | null = null;
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(false),
      "POST /api/qrcodes": (route) => {
        created = route.request().postDataJSON();
        return ok(qr({ id: "qr-new", type: "STATIC" }), 201);
      },
    });

    await page.goto("/dashboard/qrcode-generator");
    await page.getByRole("radio", { name: "Texto" }).click();
    await page.getByLabel("Texto", { exact: true }).fill("hello");
    await page.getByLabel("Título").fill("Cartaz");
    await page.getByRole("button", { name: "Gerar código QR" }).click();
    await expect.poll(() => created).not.toBeNull();
    expect(created).not.toHaveProperty("design");
    expect(created).toMatchObject({ contentType: "TEXT", content: { text: "hello" } });
  });

  test("Wi-Fi content is validated before sending and is always static", async ({ page }) => {
    await loginAs(page);
    let created: Record<string, unknown> | null = null;
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(false),
      "POST /api/qrcodes": (route) => {
        created = route.request().postDataJSON();
        return ok(qr({ id: "qr-new", type: "STATIC" }), 201);
      },
    });

    await page.goto("/dashboard/qrcode-generator");
    await page.getByRole("radio", { name: "Wi-Fi" }).click();
    await expect(page.getByText(/só existe como código QR estático/)).toBeVisible();
    await page.getByLabel("Título").fill("Rede do escritório");
    await page.getByLabel("Nome da rede (SSID)").fill("Escritorio");
    await page.getByRole("button", { name: "Gerar código QR" }).click();
    await expect(page.getByText("A password é obrigatória numa rede protegida.")).toBeVisible();
    expect(created).toBeNull();

    await page.getByLabel("Password da rede").fill("segredo123");
    await page.getByRole("button", { name: "Gerar código QR" }).click();
    await expect.poll(() => created).not.toBeNull();
    expect(created).toMatchObject({
      type: "STATIC",
      contentType: "WIFI",
      content: { ssid: "Escritorio", encryption: "WPA", password: "segredo123", hidden: false },
    });
  });

  test("edit page: Pro changes the colours and sends the design", async ({ page }) => {
    await loginAs(page);
    const saved = qr({ id: "qr-5", type: "DYNAMIC", slug: "promo55", targetUrl: "https://promo.test", imageUrl: null });
    let patched: Record<string, unknown> | null = null;
    await mockApi(page, {
      ...defaultAuthedRoutes,
      "GET /api/account/me": meRoute(),
      "GET /api/plans/my-plan": myPlanRoute(true),
      "GET /api/qrcodes/qr-5": () => ok({ qrcode: saved }),
      "PATCH /api/qrcodes/qr-5": (route) => {
        patched = route.request().postDataJSON();
        return ok({ ...saved, ...patched });
      },
    });

    await page.goto("/dashboard/qrcode-edit/qr-5");
    await page.getByRole("tab", { name: "Cor" }).click();
    await page.getByRole("group", { name: "Cor" }).getByLabel("Fundo", { exact: true }).fill("#F5F5F5");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect.poll(() => patched?.design).toEqual({ dark: "#000000", light: "#F5F5F5" });
    // O conteúdo não mudou: não vai no pedido.
    expect(patched).not.toHaveProperty("content");
  });
});
