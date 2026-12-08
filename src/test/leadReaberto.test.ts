import { describe, it, expect } from "vitest";
import { leadOcultoPorConta, tentativasDoAtendimento } from "@/lib/leads";

describe("lead que já é conta e volta a chamar", () => {
  const comConta = new Set(["convertido"]);
  it("lead convertido fica fora do funil até o cliente chamar de novo", () => {
    expect(leadOcultoPorConta({ id: "convertido" }, comConta)).toBe(true);
    expect(leadOcultoPorConta({ id: "convertido", reaberto_em: "2026-12-08T18:00:00Z" }, comConta)).toBe(false);
  });
  it("lead ligado a uma conta que nunca foi lead segue a mesma regra", () => {
    expect(leadOcultoPorConta({ id: "x", conta_id: "c1", reaberto_em: "2026-12-08T18:00:00Z" }, comConta)).toBe(false);
    expect(leadOcultoPorConta({ id: "x", conta_id: "c1", reaberto_em: null }, comConta)).toBe(true);
  });
  it("lead sem conta aparece sempre", () => {
    expect(leadOcultoPorConta({ id: "aberto" }, comConta)).toBe(false);
  });
  it("atendimento reiniciado conta só as tentativas feitas depois da volta", () => {
    const tentativas = [{ created_at: "2026-12-01T12:00:00Z" }, { created_at: "2026-12-08T19:00:00Z" }];
    expect(tentativasDoAtendimento({ data_entrada: "2026-12-08T18:00:00Z" }, tentativas)).toEqual([tentativas[1]]);
    expect(tentativasDoAtendimento({ data_entrada: "2026-11-30T00:00:00Z" }, tentativas)).toHaveLength(2);
  });
});
