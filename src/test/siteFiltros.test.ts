import { describe, expect, it } from "vitest";
import { filtrarImoveisSite, formatarValorFiltroSite, valorFiltroSite, VALORES_FILTRO_SITE } from "@/lib/siteImoveis";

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
  it("oferece valores de 500 mil até 20 milhões", () => {
    expect(VALORES_FILTRO_SITE[0]).toBe(500000);
    expect(VALORES_FILTRO_SITE.at(-1)).toBe(20000000);
    expect(VALORES_FILTRO_SITE).toContain(1000000);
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