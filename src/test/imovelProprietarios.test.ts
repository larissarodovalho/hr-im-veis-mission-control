import { beforeEach, describe, expect, it, vi } from "vitest";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { consultarProprietariosImoveis, proprietarioCorresponde } from "@/lib/imovelProprietarios";

beforeEach(() => rpc.mockReset());
describe("consulta privada de proprietários", () => {
  it("consulta por imóvel, deduplica e retorna somente nome e telefone", async () => {
    rpc.mockResolvedValue({ data: [{ imovel_id: "imovel-1", nome: "Proprietário", telefone: "66999999999" }], error: null });
    expect(await consultarProprietariosImoveis(["imovel-1", "imovel-1"])).toEqual({ "imovel-1": { nome: "Proprietário", telefone: "66999999999" } });
    expect(rpc).toHaveBeenCalledWith("consultar_proprietarios_imoveis", { p_imovel_ids: ["imovel-1"] });
  });
  it("não ultrapassa 200 imóveis por consulta", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const ids = Array.from({ length: 201 }, (_, i) => String(i));
    await consultarProprietariosImoveis(ids);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenNthCalledWith(1, "consultar_proprietarios_imoveis", { p_imovel_ids: ids.slice(0, 200) });
    expect(rpc).toHaveBeenNthCalledWith(2, "consultar_proprietarios_imoveis", { p_imovel_ids: ["200"] });
  });
  it("não disfarça falhas de autorização como proprietários ausentes", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("Acesso não autorizado") });
    await expect(consultarProprietariosImoveis(["imovel-1"])).rejects.toThrow("Acesso não autorizado");
  });
});

describe("filtro por proprietário", () => {
  const dono = { nome: "José Antônio da Silva", telefone: "(66) 99999-1234" };
  it("encontra por parte do nome, sem depender de acento ou maiúsculas", () => {
    expect(proprietarioCorresponde(dono, "jose antonio")).toBe(true);
    expect(proprietarioCorresponde(dono, "SILVA")).toBe(true);
    expect(proprietarioCorresponde(dono, "maria")).toBe(false);
  });
  it("encontra pelo telefone com ou sem máscara", () => {
    expect(proprietarioCorresponde(dono, "999991234")).toBe(true);
    expect(proprietarioCorresponde(dono, "(66) 99999")).toBe(true);
    expect(proprietarioCorresponde(dono, "8888")).toBe(false);
  });
  it("campo vazio mostra tudo; preenchido esconde imóvel sem proprietário", () => {
    expect(proprietarioCorresponde(undefined, "  ")).toBe(true);
    expect(proprietarioCorresponde(undefined, "jose")).toBe(false);
  });
});
