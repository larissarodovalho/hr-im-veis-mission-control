import { describe, expect, it } from "vitest";
import { REGIOES_INVISTA_FORA, atendeFiltroCategoria, fichaImovel, filtrarImoveisSite, filtroCategoria, linhaAreas, localImovel, precoImovel, pertenceCategoria } from "@/lib/siteImoveis";
import { montarLeadDoSite } from "@/lib/siteConfig";

describe("cartão de imóvel do site", () => {
  it("mostra terreno e área construída no formato do site", () => {
    expect(linhaAreas({ area_total: 1718, area_construida: 1138 })).toBe("1.718 m² de terreno · 1.138 m² construídos");
  });

  it("mostra a área útil do apartamento que só tem essa metragem", () => {
    expect(linhaAreas({ area_total: null, area_construida: null, area_util: 144.1 })).toBe("144 m² de área útil");
    expect(fichaImovel({ area_total: null, area_construida: null, area_util: 144.1, quartos: 3, suites: 0, banheiros: 0, vagas: 2 })[0])
      .toEqual({ valor: "144 m²", rotulo: "área útil" });
  });

  it("mostra terreno, construída e área útil juntas, nessa ordem", () => {
    expect(linhaAreas({ area_total: 300, area_construida: 200, area_util: 180 })).toBe("300 m² de terreno · 200 m² construídos · 180 m² de área útil");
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
  it("casas inclui Casa, Sobrado e Em obras, nunca Apartamento ou Terreno", () => {
    expect(["Casa", "Sobrado", "Em obras", "Apartamento", "Terreno"].filter(tipo => pertenceCategoria(tipo, "casas"))).toEqual(["Casa", "Sobrado", "Em obras"]);
  });
  it("Em obras filtra somente imóveis cadastrados com esse tipo no CRM", () => {
    const itens = [
      { id: "obra", tipo: "Em obras", bairro: "Centro", valor: 1500000 },
      { id: "casa", tipo: "Casa", bairro: "Centro", valor: 1500000 },
      { id: "sobrado", tipo: "Sobrado", bairro: "Centro", valor: 1500000 },
    ];
    expect(filtrarImoveisSite(itens, "Centro", 1000000, 2000000, "Em obras").map(i => i.id)).toEqual(["obra"]);
    expect(filtrarImoveisSite(itens, "", null, null).map(i => i.id)).toEqual(["obra", "casa", "sobrado"]);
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
  it("um imóvel marcado só como Oportunidade aparece na página Oportunidades, mesmo sem ser GI", () => {
    const carpeDiem = { tipo: "Casa", oportunidade: true, gestao_inteligente: false };
    expect(atendeFiltroCategoria(carpeDiem, filtroCategoria("oportunidades"))).toBe(true);
    expect(atendeFiltroCategoria(carpeDiem, filtroCategoria("gi"))).toBe(false);
  });
  it("Invista Fora depende só da marcação do CRM e filtra pela região escolhida", () => {
    expect(atendeFiltroCategoria({ tipo: "Apartamento", invista_fora: true }, filtroCategoria("invista"))).toBe(true);
    expect(atendeFiltroCategoria({ tipo: "Apartamento", gestao_inteligente: true }, filtroCategoria("invista"))).toBe(false);
    expect([...REGIOES_INVISTA_FORA]).toEqual(["Estados Unidos", "São Paulo", "Rio de Janeiro", "Santa Catarina", "Nordeste"]);
    const itens = [
      { bairro: null, valor: 1, tipo: "Casa", invista_fora_regiao: "Estados Unidos" },
      { bairro: null, valor: 1, tipo: "Apartamento", invista_fora_regiao: "Nordeste" },
    ];
    expect(filtrarImoveisSite(itens, "", null, null, "Todos", "Nordeste")).toEqual([itens[1]]);
    expect(filtrarImoveisSite(itens, "", null, null, "Todos", "Todos")).toHaveLength(2);
  });
});
