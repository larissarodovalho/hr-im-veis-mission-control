import { describe, expect, it } from "vitest";
import { ehErroDeVersaoAntiga, podeRecarregar } from "@/lib/versaoNova";

describe("recarga após atualização do sistema", () => {
  it("reconhece o erro de arquivo da versão anterior", () => {
    expect(
      ehErroDeVersaoAntiga(
        new TypeError("Failed to fetch dynamically imported module: https://x/assets/route-rc_Si7So.js"),
      ),
    ).toBe(true);
    expect(ehErroDeVersaoAntiga(new Error("Importing a module script failed."))).toBe(true);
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
});
