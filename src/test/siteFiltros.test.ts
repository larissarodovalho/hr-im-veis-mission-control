import { describe, expect, it } from "vitest";
import { filtrarImoveisSite, formatarValorFiltroSite, valorFiltroSite, FAIXAS_VALOR_SITE } from "@/lib/siteImoveis";

const itens = [
  { id: "a", bairro: "Centro", tipo: "Casa", valor: 500000 },
  { id: "b", bairro: "Centro", tipo: "Sobrado", valor: 1000000 },
  { id: "c", bairro: "Jardim", tipo: "Casa", valor: 1500000 },
  { id: "d", bairro: "Centro", tipo: "Casa", valor: null },
];
describe("filtros de imóveis do site", () => {
  it("restaura o filtro pelo bairro selecionado sem incluir nomes parciais", () => {
    expect(filtrarImoveisSite(itens, "cen", null, null)).toHaveLength(0);
    expect(filtrarImoveisSite(itens, "Centro", null, null).map(i => i.id)).toEqual(["a", "b", "d"]);
  });
  it("oferece faixas de 500 mil a 1 milhão, 1 a 2 milhões e até 20 milhões", () => {
    expect(FAIXAS_VALOR_SITE[0]).toMatchObject({ minimo: 500000, maximo: 1000000 });
    expect(FAIXAS_VALOR_SITE[1]).toMatchObject({ minimo: 1000000, maximo: 2000000 });
    expect(FAIXAS_VALOR_SITE.at(-1)).toMatchObject({ minimo: 19000000, maximo: 20000000 });
    const faixa = FAIXAS_VALOR_SITE[1];
    expect(filtrarImoveisSite(itens, "", faixa!.minimo, faixa!.maximo).map(i => i.id)).toEqual(["b", "c"]);
  });
  it("seleciona o bairro sem depender de espaços e maiúsculas", () => {
    expect(filtrarImoveisSite(itens, " centro ", null, null).map(i => i.id)).toEqual(["a", "b", "d"]);
  });
  it("aplica mínimo e máximo inclusivos em conjunto com bairro", () => {
    expect(filtrarImoveisSite(itens, "Centro", 500000, 1000000).map(i => i.id)).toEqual(["a", "b"]);
  });
  it("combina o tipo com os demais filtros", () => {
    expect(filtrarImoveisSite(itens, "Centro", 500000, 1000000, "Casa").map(i => i.id)).toEqual(["a"]);
  });
  it("omite preços desconhecidos apenas quando há limite de preço", () => {
    expect(filtrarImoveisSite(itens, "", null, null)).toHaveLength(4);
    expect(filtrarImoveisSite(itens, "", null, 500000).map(i => i.id)).toEqual(["a"]);
    expect(filtrarImoveisSite(itens, "", 1500000, null).map(i => i.id)).toEqual(["c"]);
  });
  it("interpreta e formata valores em reais com separador brasileiro", () => {
    expect(valorFiltroSite("1.500.000")).toBe(1500000);
    expect(formatarValorFiltroSite("1500000")).toBe("1.500.000");
    expect(valorFiltroSite("")).toBeNull();
  });
});