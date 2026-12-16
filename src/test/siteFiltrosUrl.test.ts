import { describe, expect, it } from "vitest";
import { parametrosFiltrosSite, validarFiltrosSite } from "@/lib/siteFiltrosUrl";

describe("filtros públicos preservados na navegação", () => {
  it("restaura o bairro da URL ao voltar ou recarregar a categoria", () => {
    const params = parametrosFiltrosSite(new URLSearchParams(), { bairro: "Aquarela dos Poemas" });
    const restored = new URLSearchParams(params.toString());
    expect(validarFiltrosSite(Object.fromEntries(restored))).toEqual({ bairro: "Aquarela dos Poemas" });
  });
  it("mantém os demais filtros ao mudar o bairro", () => {
    const params = parametrosFiltrosSite(new URLSearchParams("tipo=Sobrado&faixa=1&q=teste"), { bairro: "Centro" });
    expect(Object.fromEntries(params)).toEqual({ tipo: "Sobrado", faixa: "1", q: "teste", bairro: "Centro" });
  });
  it("limpa todos os filtros de uma vez sem apagar outros parâmetros", () => {
    const params = parametrosFiltrosSite(new URLSearchParams("bairro=Centro&faixa=1&tipo=Casa&q=teste"), { bairro: "", faixa: "todas", tipo: "Todos" });
    expect(params.toString()).toBe("q=teste");
  });
  it("preserva a seleção de região e empreendimento", () => {
    expect(parametrosFiltrosSite(new URLSearchParams(), { tipo: "Rio de Janeiro", empreendimento: "Méditerranée" }).get("tipo")).toBe("Rio de Janeiro");
    expect(validarFiltrosSite({ empreendimento: "Méditerranée", bairro: 2, tipo: null })).toEqual({ empreendimento: "Méditerranée" });
  });
});