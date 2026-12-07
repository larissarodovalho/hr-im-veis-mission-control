import { describe, expect, it } from "vitest";
import { CONDOMINIOS_SINOP, contatoCondominio } from "@/lib/siteCondominios";
import { SITE_CONTATOS } from "@/lib/siteConfig";

describe("vitrine de empreendimentos entregues de Sinop", () => {
  it("inclui somente os oito empreendimentos entregues de Sinop, MT", () => {
    expect(CONDOMINIOS_SINOP.map(c => c.nome)).toEqual([
      "Carpe Diem", "Aquarela da Mata", "Aquarela dos Poemas", "Alameda das Cores",
      "Portal da Mata", "Mondrian", "Aquarela das Artes", "Aquarela Brasil",
    ]);
    for (const condominio of CONDOMINIOS_SINOP) {
      expect(condominio.cidade).toBe("Sinop");
      expect(condominio.estado).toBe("MT");
      expect(condominio.entregue).toBe(true);
    }
  });
  it("encaminha o interesse ao chatbot com o condomínio identificado", () => {
    for (const condominio of CONDOMINIOS_SINOP) {
      const url = new URL(contatoCondominio(condominio.nome));
      expect(url.origin + url.pathname).toBe(SITE_CONTATOS.whatsappUrl);
      expect(url.searchParams.get("text")).toContain(condominio.nome);
      expect(url.searchParams.get("text")).toContain("Sinop");
    }
  });
});