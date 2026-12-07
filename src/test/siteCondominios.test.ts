import { describe, expect, it } from "vitest";
import { CONDOMINIOS_SINOP, LANCAMENTOS_SINOP, contatoCondominio, contatoLancamento } from "@/lib/siteCondominios";
import { SITE_CONTATOS } from "@/lib/siteConfig";

describe("vitrine de empreendimentos entregues de Sinop", () => {
  it("lista os oito entregues da JMD e os quatro condomínios pedidos em 07/12/2026", () => {
    expect(CONDOMINIOS_SINOP.map(c => c.nome)).toEqual([
      "Carpe Diem", "Aquarela da Mata", "Aquarela dos Poemas", "Alameda das Cores",
      "Portal da Mata", "Mondrian", "Aquarela das Artes", "Aquarela Brasil",
      "Platini Urban Park", "Oásis da Amazônia", "Tuim Residencial", "Premier Aero Náutico Residencial",
    ]);
    for (const condominio of CONDOMINIOS_SINOP) {
      expect(condominio.cidade).toBe("Sinop");
      expect(condominio.estado).toBe("MT");
      expect(condominio.fotos).toHaveLength(3);
    }
    expect(CONDOMINIOS_SINOP.filter(c => c.entregue).length).toBe(8);
  });
  it("encaminha o interesse ao chatbot com o condomínio identificado", () => {
    for (const condominio of CONDOMINIOS_SINOP) {
      const url = new URL(contatoCondominio(condominio.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(condominio.nome);
      expect(url.searchParams.get("text")).toContain("Sinop");
    }
  });
  it("lista os cinco lançamentos pedidos em 07/12/2026 e leva cada um ao chatbot", () => {
    expect(LANCAMENTOS_SINOP.map(l => l.nome)).toEqual(["Oikos Bella Suíça", "Raízes", "Edifício Van Gogh", "Parque Sinop", "Maison Monet"]);
    for (const lancamento of LANCAMENTOS_SINOP) {
      expect(lancamento.fotos).toHaveLength(3);
      expect(lancamento.entregue).toBe(false);
      const url = new URL(contatoLancamento(lancamento.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(lancamento.nome);
    }
  });
});
