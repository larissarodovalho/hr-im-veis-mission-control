import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ehErroDeVersaoAntiga,
  podeRecarregar,
  recarregarParaVersaoNova,
  resetarEstadoRecargaParaTeste,
} from "@/lib/versaoNova";

describe("recarga após atualização do sistema", () => {
  beforeEach(() => {
    resetarEstadoRecargaParaTeste();
    window.sessionStorage.clear();
    window.name = "";
  });

  it("reconhece o erro de arquivo da versão anterior", () => {
    expect(
      ehErroDeVersaoAntiga(
        new TypeError("Failed to fetch dynamically imported module: https://x/assets/route-rc_Si7So.js"),
      ),
    ).toBe(true);
    expect(ehErroDeVersaoAntiga(new Error("Importing a module script failed."))).toBe(true);
    expect(
      ehErroDeVersaoAntiga({
        message: "Failed to fetch dynamically imported module: https://x/assets/_id-JnlNLrIO.js",
      }),
    ).toBe(true);
  });

  it("não trata outros erros como versão antiga", () => {
    expect(ehErroDeVersaoAntiga(new Error("permission denied for table contas"))).toBe(false);
    expect(ehErroDeVersaoAntiga(undefined)).toBe(false);
  });

  it("recarrega só uma vez por minuto", () => {
    const agora = 1_000_000;
    expect(podeRecarregar(null, agora)).toBe(true);
    expect(podeRecarregar(String(agora - 5_000), agora)).toBe(false);
    expect(podeRecarregar(String(agora - 61_000), agora)).toBe(true);
  });

  it("não dispara erro falso quando uma recarga já está em andamento na mesma página", () => {
    const reload = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    try {
      expect(recarregarParaVersaoNova()).toBe(true);
      expect(recarregarParaVersaoNova()).toBe(true);
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
    }
  });

  it("recarrega usando window.name quando sessionStorage está bloqueado", () => {
    const reload = vi.fn();
    const originalLocation = window.location;
    const getSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    const setSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    try {
      expect(recarregarParaVersaoNova()).toBe(true);
      expect(reload).toHaveBeenCalledTimes(1);
      resetarEstadoRecargaParaTeste();
      expect(recarregarParaVersaoNova()).toBe(false);
    } finally {
      getSpy.mockRestore();
      setSpy.mockRestore();
      Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
    }
  });
});
