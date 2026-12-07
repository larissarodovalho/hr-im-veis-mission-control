import { beforeEach, describe, expect, it, vi } from "vitest";

const banco = vi.hoisted(() => {
  const consulta = {
    select: vi.fn(), eq: vi.fn(), in: vi.fn(), order: vi.fn(), range: vi.fn(), limit: vi.fn(),
  };
  return { consulta, from: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: banco.from } }));
import { buscarImoveisCategoria, buscarImoveisDestaque } from "@/lib/siteImoveis";

beforeEach(() => {
  vi.clearAllMocks();
  banco.from.mockReturnValue(banco.consulta);
  for (const method of [banco.consulta.select, banco.consulta.eq, banco.consulta.in, banco.consulta.order]) {
    method.mockReturnValue(banco.consulta);
  }
  banco.consulta.range.mockResolvedValue({ data: [], error: null });
  banco.consulta.limit.mockResolvedValue({ data: [], error: null });
});

describe("consulta de oportunidades do site", () => {
  it("consulta lançamentos publicados pela classificação do CRM, independente do tipo", async () => {
    const imovel = { id: "lancamento-1", tipo: "Apartamento", lancamento: true };
    banco.consulta.range.mockResolvedValueOnce({ data: [imovel], error: null });
    expect(await buscarImoveisCategoria("lancamentos")).toEqual([imovel]);
    expect(banco.from).toHaveBeenCalledWith("imoveis_public");
    expect(banco.consulta.eq).toHaveBeenCalledWith("lancamento", true);
    expect(banco.consulta.in).not.toHaveBeenCalled();
  });
  it("consulta somente a visão publicada e a classificação marcada, sem restringir tipo", async () => {
    const imovel = { id: "oportunidade-1", tipo: "Apartamento", oportunidade: true };
    banco.consulta.range.mockResolvedValueOnce({ data: [imovel], error: null });
    expect(await buscarImoveisCategoria("oportunidades")).toEqual([imovel]);
    expect(banco.from).toHaveBeenCalledWith("imoveis_public");
    expect(banco.consulta.eq).toHaveBeenCalledWith("oportunidade", true);
    expect(banco.consulta.in).not.toHaveBeenCalled();
  });
  it("consulta GI pela classificação do CRM, a mesma regra conferida nos testes de categoria", async () => {
    const imovel = { id: "gi-1", tipo: "Casa", gestao_inteligente: true };
    banco.consulta.range.mockResolvedValueOnce({ data: [imovel], error: null });
    expect(await buscarImoveisCategoria("gi")).toEqual([imovel]);
    expect(banco.from).toHaveBeenCalledWith("imoveis_public");
    expect(banco.consulta.eq).toHaveBeenCalledWith("gestao_inteligente", true);
    expect(banco.consulta.in).not.toHaveBeenCalled();
  });
  it("mantém busca de casas pelo tipo sem depender da classificação", async () => {
    await buscarImoveisCategoria("casas");
    expect(banco.consulta.in).toHaveBeenCalledWith("tipo", ["Casa", "Sobrado", "Em obras"]);
    expect(banco.consulta.eq).not.toHaveBeenCalled();
  });
  it("busca oportunidades além do primeiro lote sem perder imóveis", async () => {
    const primeira = Array.from({ length: 200 }, (_, n) => ({ id: String(n) }));
    banco.consulta.range.mockResolvedValueOnce({ data: primeira, error: null })
      .mockResolvedValueOnce({ data: [{ id: "200" }], error: null });
    const resultado = await buscarImoveisCategoria("oportunidades");
    expect(resultado).toHaveLength(201);
    expect(resultado[200]).toEqual({ id: "200" });
    expect(banco.consulta.range).toHaveBeenNthCalledWith(2, 200, 399);
  });
});

describe("destaques GI da página inicial", () => {
  it("exige as marcações GI e destaque e mantém no máximo 6 imóveis", async () => {
    const imovel = { id: "gi-destaque-1", gestao_inteligente: true };
    banco.consulta.limit.mockResolvedValueOnce({ data: [imovel], error: null });

    expect(await buscarImoveisDestaque(6)).toEqual([imovel]);
    expect(banco.from).toHaveBeenCalledWith("imoveis_public");
    expect(banco.consulta.eq).toHaveBeenCalledWith("gestao_inteligente", true);
    expect(banco.consulta.eq).toHaveBeenCalledWith("destaque", true);
    expect(banco.consulta.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(banco.consulta.limit).toHaveBeenCalledWith(6);
    expect(banco.consulta.in).not.toHaveBeenCalled();
  });
});