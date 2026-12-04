import { describe, expect, it } from "vitest";
import { ABA_GI, ABA_OPORTUNIDADES, atendeFiltroCategoria, fichaImovel, filtrarImoveisSite, filtroCategoria, linhaAreas, localImovel, precoImovel, pertenceCategoria } from "@/lib/siteImoveis";
import { montarLeadDoSite } from "@/lib/siteConfig";

describe("cartão de imóvel do site", () => {
  it("mostra terreno e área construída no formato do site", () => {
    expect(linhaAreas({ area_total: 1718, area_construida: 1138 })).toBe("1.718 m² de terreno · 1.138 m² construídos");
  });

  it("omite a área que não foi cadastrada", () => {
    expect(linhaAreas({ area_total: 558, area_construida: null })).toBe("558 m² de terreno");
    expect(linhaAreas({ area_total: null, area_construida: null })).toBe("");
  });

  it("não mostra área digitada errada no cadastro (1.72 em vez de 1718)", () => {
    expect(linhaAreas({ area_total: 1.72, area_construida: 1.138 })).toBe("");
  });

  it("sem preço, mostra Consulte o valor", () => {
    expect(precoImovel(null)).toBe("Consulte o valor");
    expect(precoImovel(0)).toBe("Consulte o valor");
    expect(precoImovel(4980000).replace(/\s/g, " ")).toBe("R$ 4.980.000,00");
  });

  it("junta bairro e cidade", () => {
    expect(localImovel({ bairro: "Condomínio Tuim", cidade: "Sinop " })).toBe("Condomínio Tuim · Sinop");
    expect(localImovel({ bairro: null, cidade: "Sinop" })).toBe("Sinop");
  });
});

describe("formulário do site", () => {
  it("grava o contato como lead novo no CRM, com a página de origem", () => {
    expect(
      montarLeadDoSite(
        { nome: " Ana ", telefone: "(66) 99999-0000", email: "", mensagem: "Procuro casa em condomínio" },
        "página inicial",
      ),
    ).toEqual({
      nome: "Ana",
      telefone: "(66) 99999-0000",
      email: null,
      observacoes: "Procuro casa em condomínio\n\nEnviado pelo site (página inicial).",
      origem: "Formulário Site",
      status: "novo",
      etapa_funil: "Novo Lead",
      tags: ["site"],
    });
  });

  it("sem mensagem, as observações trazem só a página de origem", () => {
    expect(montarLeadDoSite({ nome: "Ana", telefone: "66999990000" }, "casas").observacoes).toBe(
      "Enviado pelo site (casas).",
    );
  });
});

describe("ficha do imóvel", () => {
  it("lista só o que tem dado, com singular e plural", () => {
    expect(
      fichaImovel({ area_total: 370.91, area_construida: 287.57, quartos: 3, suites: 0, banheiros: 4, vagas: 1 }),
    ).toEqual([
      { valor: "371 m²", rotulo: "terreno" },
      { valor: "288 m²", rotulo: "construída" },
      { valor: "3", rotulo: "quartos" },
      { valor: "4", rotulo: "banheiros" },
      { valor: "1", rotulo: "vaga" },
    ]);
  });
});

describe("categorias públicas do CRM", () => {
  it("lançamentos exige marcação própria sem depender de oportunidade nem alterar tipo", () => {
    expect(pertenceCategoria("Apartamento", "lancamentos", false, true)).toBe(true);
    expect(pertenceCategoria("Apartamento", "lancamentos", true, false)).toBe(false);
    expect(pertenceCategoria("Apartamento", "apartamentos", false, true)).toBe(true);
    expect(pertenceCategoria("Apartamento", "oportunidades", false, true)).toBe(false);
  });
  it("casas inclui Casa e Sobrado, nunca Apartamento ou Terreno", () => {
    expect(["Casa", "Sobrado", "Apartamento", "Terreno"].filter(tipo => pertenceCategoria(tipo, "casas"))).toEqual(["Casa", "Sobrado"]);
  });
  it("apartamentos inclui apenas Apartamento", () => {
    expect(["Casa", "Sobrado", "Apartamento", "Terreno"].filter(tipo => pertenceCategoria(tipo, "apartamentos"))).toEqual(["Apartamento"]);
  });
  it("lotes inclui Terreno e Lote", () => {
    expect(["Casa", "Terreno", "Lote", "Apartamento"].filter(tipo => pertenceCategoria(tipo, "lotes"))).toEqual(["Terreno", "Lote"]);
  });
  it("oportunidades depende da classificação explícita do CRM, independente do tipo", () => {
    for (const tipo of ["Casa", "Apartamento", "Terreno"]) {
      expect(pertenceCategoria(tipo, "oportunidades", true)).toBe(true);
      expect(pertenceCategoria(tipo, "oportunidades", false)).toBe(false);
    }
  });
  it("classificar como oportunidade não remove o imóvel da categoria original", () => {
    expect(pertenceCategoria("Casa", "casas", true)).toBe(true);
    expect(pertenceCategoria("Apartamento", "apartamentos", true)).toBe(true);
  });
  it("GI - Gestão Inteligente depende só da marcação do CRM e não tira o imóvel de Casas", () => {
    for (const tipo of ["Casa", "Apartamento", "Terreno"]) {
      expect(pertenceCategoria(tipo, "gi", false, false, true)).toBe(true);
      expect(pertenceCategoria(tipo, "gi", true, true, false)).toBe(false);
    }
    expect(pertenceCategoria("Casa", "casas", false, false, true)).toBe(true);
    expect(atendeFiltroCategoria({ tipo: "Casa", gestao_inteligente: true }, filtroCategoria("gi"))).toBe(true);
  });
  it("em Casas, a aba GI mostra apenas os imóveis marcados como GI", () => {
    const casas = [
      { id: "a", tipo: "Casa", bairro: null, valor: null, gestao_inteligente: true },
      { id: "b", tipo: "Sobrado", bairro: null, valor: null, gestao_inteligente: false },
      { id: "c", tipo: "Sobrado", bairro: null, valor: null, gestao_inteligente: true },
    ];
    expect(filtrarImoveisSite(casas, "", null, null, ABA_GI).map(i => i.id)).toEqual(["a", "c"]);
    expect(filtrarImoveisSite(casas, "", null, null, "Todos")).toHaveLength(3);
  });
  it("a aba Oportunidades mostra apenas os imóveis marcados como Oportunidade", () => {
    const casas = [
      { id: "a", tipo: "Casa", bairro: null, valor: null, oportunidade: true, gestao_inteligente: false },
      { id: "b", tipo: "Sobrado", bairro: null, valor: null, oportunidade: false, gestao_inteligente: true },
    ];
    expect(filtrarImoveisSite(casas, "", null, null, ABA_OPORTUNIDADES).map(i => i.id)).toEqual(["a"]);
    expect(filtrarImoveisSite(casas, "", null, null, ABA_GI).map(i => i.id)).toEqual(["b"]);
  });
});
