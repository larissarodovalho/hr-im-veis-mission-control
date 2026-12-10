import { describe, expect, it } from "vitest";
import { CONDOMINIOS_SINOP, LANCAMENTOS_SINOP, EMPREENDIMENTOS_INVISTA_FORA, contatoCondominio, contatoLancamento, contatoInvistaFora } from "@/lib/siteCondominios";
import { REGIOES_INVISTA_FORA } from "@/lib/siteImoveis";
import { SITE_CONTATOS } from "@/lib/siteConfig";

describe("vitrine de empreendimentos entregues de Sinop", () => {
  it("lista os oito entregues da JMD, os condomínios existentes e acrescenta o Méditerranée", () => {
    expect(CONDOMINIOS_SINOP.map(c => c.nome)).toEqual([
      "Carpe Diem", "Aquarela da Mata", "Aquarela dos Poemas", "Alameda das Cores",
      "Portal da Mata", "Mondrian", "Aquarela das Artes", "Aquarela Brasil",
      "Platini Urban Park", "Oásis da Amazônia", "Tuim Residencial", "Premier Aero Náutico Residencial",
      "Condomínio Praia Uatumã", "Condomínio Méditerranée",
    ]);
    for (const condominio of CONDOMINIOS_SINOP) {
      expect(condominio.cidade).toBe("Sinop");
      expect(condominio.estado).toBe("MT");
      expect(condominio.fotos).toHaveLength(3);
    }
    expect(CONDOMINIOS_SINOP.filter(c => c.entregue).length).toBe(9);
  });
  it("inclui o Praia Uatumã entregue dentro do Oásis, com três fotos e nove extras", () => {
    const uatuma = CONDOMINIOS_SINOP.find(c => c.nome === "Condomínio Praia Uatumã");
    expect(uatuma).toBeDefined();
    expect(uatuma?.entregue).toBe(true);
    expect(uatuma?.local).toBe("Oásis da Amazônia · região de Sinop · MT");
    expect(uatuma?.fotos).toHaveLength(3);
    expect(uatuma?.fotosExtras).toHaveLength(9);
  });
  it("inclui o Méditerranée em Terrenos com doze fotos e contato da central", () => {
    const item = CONDOMINIOS_SINOP.find(c => c.nome === "Condomínio Méditerranée");
    expect(item?.cidade).toBe("Sinop");
    expect(item?.fotos).toHaveLength(3);
    expect(item?.fotosExtras).toHaveLength(9);
    const url = new URL(contatoCondominio("Condomínio Méditerranée"));
    expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
    expect(url.searchParams.get("text")).toContain("Condomínio Méditerranée");
  });
  it("encaminha o interesse ao chatbot com o condomínio identificado", () => {
    for (const condominio of CONDOMINIOS_SINOP) {
      const url = new URL(contatoCondominio(condominio.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(condominio.nome);
      expect(url.searchParams.get("text")).toContain("Sinop");
    }
  });
  it("lista os empreendimentos da vitrine de Lançamentos e leva cada um ao chatbot", () => {
    expect(LANCAMENTOS_SINOP.map(l => l.nome)).toEqual(["Kairós Residence", "Oikos Bella Suíça", "Raízes", "Edifício Van Gogh", "Parque Sinop", "Maison Monet", "Duottori Residence", "Edifício Blend Home & Business", "Gran Hall Work + Live", "Vivenda das Araucárias"]);
    for (const lancamento of LANCAMENTOS_SINOP) {
      expect(lancamento.fotos).toHaveLength(3);
      const url = new URL(contatoLancamento(lancamento.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(lancamento.nome);
    }
  });
  it("coloca Kairós Residence em primeiro, com dez imagens e sem marcar como entregue", () => {
    const kairos = LANCAMENTOS_SINOP[0];
    expect(kairos?.nome).toBe("Kairós Residence");
    expect(kairos?.entregue).toBe(false);
    expect(kairos?.fotos).toHaveLength(3);
    expect(kairos?.fotosExtras).toHaveLength(7);
  });
  it("mantém três fotos na página e guarda as demais para a foto ampliada", () => {
    for (const item of [...CONDOMINIOS_SINOP, ...LANCAMENTOS_SINOP]) {
      expect(item.fotos).toHaveLength(3);
      expect(item.fotosExtras.length).toBeLessThanOrEqual(9);
      const todas = [...item.fotos, ...item.fotosExtras];
      expect(new Set(todas).size).toBe(todas.length);
    }
  });
  it("mostra o Cabral 170 (São Paulo) e o Villa da Praia (Rio de Janeiro) na vitrine de Invista Fora, com doze fotos e contato pelo chatbot", () => {
    expect(EMPREENDIMENTOS_INVISTA_FORA.map(e => e.nome)).toEqual(["Cabral 170", "Villa da Praia"]);
    for (const item of EMPREENDIMENTOS_INVISTA_FORA) {
      expect(REGIOES_INVISTA_FORA).toContain(item.regiao);
      expect(item.fotos).toHaveLength(3);
      expect(item.fotosExtras.length).toBeLessThanOrEqual(9);
      const todas = [...item.fotos, ...item.fotosExtras];
      expect(new Set(todas).size).toBe(todas.length);
      const url = new URL(contatoInvistaFora(item.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(`${item.nome}, em ${item.cidade}`);
    }
    expect(EMPREENDIMENTOS_INVISTA_FORA[0].regiao).toBe("São Paulo");
    expect(EMPREENDIMENTOS_INVISTA_FORA[0].fotosExtras).toHaveLength(9);
    expect(EMPREENDIMENTOS_INVISTA_FORA[1].regiao).toBe("Rio de Janeiro");
    expect(EMPREENDIMENTOS_INVISTA_FORA[1].fotosExtras).toHaveLength(9);
  });
});
