import { describe, expect, it } from "vitest";
import { paginaPublicaGtm, registrarPaginaTagManager, SITE_GTM_ID } from "@/lib/siteTagManager";

describe("Tag Manager do site público", () => {
  it("instala o contêiner fornecido uma vez e não duplica a mesma página", () => {
    window.history.replaceState({}, "", "/");
    registrarPaginaTagManager("/");
    registrarPaginaTagManager("/");
    registrarPaginaTagManager("/casas");
    expect(SITE_GTM_ID).toBe("GTM-NKR6RHQT");
    expect(document.querySelectorAll("#hr-site-gtm")).toHaveLength(1);
    expect(document.querySelector<HTMLScriptElement>("#hr-site-gtm")?.src)
      .toBe("https://www.googletagmanager.com/gtm.js?id=GTM-NKR6RHQT");
    const janela = window as Window & { dataLayer?: Record<string, unknown>[] };
    expect(janela.dataLayer?.filter((entry) => entry["event"] === "site_page_view"))
      .toEqual([{ event: "site_page_view", page_path: "/" }, { event: "site_page_view", page_path: "/casas" }]);
  });

  it("exclui CRM e autenticação do acompanhamento", () => {
    for (const path of ["/crm", "/crm/contas", "/auth", "/redefinir-senha", "/app"]) {
      expect(paginaPublicaGtm(path)).toBe(false);
    }
    expect(paginaPublicaGtm("/imovel/123")).toBe(true);
    expect(paginaPublicaGtm("/lancamentos")).toBe(true);
  });
});