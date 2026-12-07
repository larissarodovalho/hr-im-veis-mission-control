import { describe, expect, it } from "vitest";
import { temPrecoOportunidade, validarPrecoOportunidade } from "@/lib/imovelPreco";
import { filtrarImoveisSite } from "@/lib/siteImoveis";

describe("valor de oportunidade", () => {
  it("preserva 4.500.000 como preço atual e 6.500.000 como referência", () => {
    const imovel = { valor: 4500000, valor_original: 6500000, oportunidade: true };
    expect(temPrecoOportunidade(imovel)).toBe(true);
    expect(imovel.valor).toBe(4500000);
    expect(validarPrecoOportunidade("4500000.00", "6500000.00", true)).toBeNull();
  });
  it("não inventa desconto para oportunidades sem preço anterior", () => {
    expect(temPrecoOportunidade({ valor: 4500000, oportunidade: true })).toBe(false);
    expect(validarPrecoOportunidade("4500000", "", true)).toBeNull();
  });
  it("filtra pelo preço de oportunidade de 4.500.000, não pelo original de 6.500.000", () => {
    const imovel = { valor: 4500000, valor_original: 6500000, oportunidade: true, tipo: "Casa", bairro: "" };
    expect(filtrarImoveisSite([imovel], "", 4000000, 5000000)).toEqual([imovel]);
    expect(filtrarImoveisSite([imovel], "", 6000000, 7000000)).toEqual([]);
  });
  it("não mostra comparação quando a classificação é desmarcada", () => {
    expect(temPrecoOportunidade({ valor: 4500000, valor_original: 6500000, oportunidade: false })).toBe(false);
  });
  it("rejeita preço de oportunidade igual, superior, zerado ou inválido", () => {
    for (const valor of ["6500000", "7000000", "0", "NaN"]) {
      expect(validarPrecoOportunidade(valor, "6500000", true)).not.toBeNull();
    }
    expect(validarPrecoOportunidade("4500000", "NaN", true)).not.toBeNull();
  });
});