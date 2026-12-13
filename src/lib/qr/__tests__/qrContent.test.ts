import { describe, expect, it } from "bun:test";

import { encodeContent, parseContent, summarizeContent, toApiData } from "../qrContent";
import { renderQrSvg } from "../qrRender";
import { designForPlan, isPlainDesign } from "@/hooks/use_qrContentDraft";

describe("parseContent", () => {
  it("devolve chaves de erro por campo", () => {
    const result = parseContent("WIFI", { ssid: "", encryption: "WPA", password: "", hidden: false });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors).toEqual({ ssid: "required", password: "passwordRequired" });
  });

  it("aceita Wi-Fi aberto sem password e codifica com escapes", () => {
    const result = parseContent("WIFI", { ssid: "Casa;1", encryption: "nopass", password: "", hidden: true });
    expect(result.success).toBe(true);
    if (result.success) expect(encodeContent(result.content)).toBe("WIFI:T:nopass;S:Casa\\;1;H:true;;");
  });

  it("rejeita evento que acaba antes de começar", () => {
    const result = parseContent("EVENT", { title: "X", start: "2026-12-20T10:00", end: "2026-12-20T09:00" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors.end).toBe("endBeforeStart");
  });

  it("converte datas locais do evento para ISO antes de enviar", () => {
    const result = parseContent("EVENT", { title: "X", start: "2026-12-20T10:00", end: "2026-12-20T11:00" });
    expect(result.success).toBe(true);
    if (result.success) {
      const data = toApiData(result.content) as { start: string };
      expect(data.start).toMatch(/Z$/);
    }
  });
});

describe("summarizeContent", () => {
  it("mostra o essencial de cada tipo", () => {
    expect(summarizeContent("VCARD", { firstName: "Ana", lastName: "Silva" })).toBe("Ana Silva");
    expect(summarizeContent("WIFI", { ssid: "Escritório" })).toBe("Escritório");
    expect(summarizeContent("LOCATION", { latitude: -8.8, longitude: 13.2 })).toBe("-8.8, 13.2");
    expect(summarizeContent(null, null)).toBeNull();
  });
});

describe("design por plano", () => {
  const rich = {
    dark: "#112233",
    light: "#FFFFFF",
    gradient: { type: "linear" as const, to: "#000000", rotation: 45 },
    dotStyle: "dots" as const,
    logo: "data:image/png;base64,AAAA",
    frame: { style: "bottom" as const, text: "LEIA-ME", color: "#000000", textColor: "#FFFFFF" },
  };

  it("o plano Free mantém formas e moldura e perde cores e logótipo", () => {
    const free = designForPlan(rich, false);
    expect(free).toMatchObject({ dark: "#000000", gradient: null, logo: null, dotStyle: "dots" });
    expect(free.frame?.text).toBe("LEIA-ME");
    expect(isPlainDesign(free)).toBe(false);
  });

  it("preto sobre branco quadrado é o design simples", () => {
    expect(isPlainDesign({ dark: "#000000", light: "#ffffff" })).toBe(true);
  });

  it("a pré-visualização desenha a moldura abaixo do QR", () => {
    const { width, height, svg } = renderQrSvg("https://qr.expressers.ao", designForPlan(rich, false));
    expect(height).toBeGreaterThan(width);
    expect(svg).toContain("LEIA-ME");
  });
});
