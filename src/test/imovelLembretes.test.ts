import { describe, expect, it } from "vitest";
import { prazoLembrete, rotuloImovel, validarLembrete } from "@/lib/imovelLembretes";

describe("lembrete de disponibilidade do imóvel", () => {
  it("só é criado para o corretor captador ativo do imóvel", () => {
    expect(validarLembrete({ captadorId: "", prazo: "2026-12-25T09:00" })).toMatch(/captador/);
    expect(validarLembrete({ captadorId: "u1", captadorAtivo: false, prazo: "2026-12-25T09:00" })).toMatch(/desativado/);
    expect(validarLembrete({ captadorId: "u1", captadorAtivo: true, prazo: "2026-12-25T09:00" })).toBeNull();
  });
  it("exige uma data futura para entrar na agenda", () => {
    expect(validarLembrete({ captadorId: "u1", captadorAtivo: true, prazo: "" })).toMatch(/data/);
  });
  it("calcula o dia a partir de hoje em Cuiabá, às 9h, virando mês e ano", () => {
    expect(prazoLembrete(15, "2026-12-10")).toBe("2026-12-25T09:00");
    expect(prazoLembrete(30, "2026-12-10")).toBe("2027-01-09T09:00");
  });
  it("identifica o imóvel pelo código e título", () => {
    expect(rotuloImovel({ codigo: "HR-0128", titulo: "Casa Aquarela" })).toBe("HR-0128 · Casa Aquarela");
    expect(rotuloImovel({ codigo: null, titulo: "Casa Aquarela" })).toBe("Casa Aquarela");
  });
});
