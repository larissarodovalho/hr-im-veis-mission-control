import { describe, expect, it } from "vitest";
import { contarVisitas, resumirPorCliente, resumirPorImovel, type VisitaRel } from "@/lib/visitasRelatorio";

let n = 0;
const visita = (conta: string | null, imovel: string | null, status = "Agendada", extra: Partial<VisitaRel> = {}): VisitaRel => ({
  id: `v${++n}`, conta_id: conta, lead_id: null, imovel_id: imovel, corretor_id: "jorge",
  data_visita: `2026-12-0${(n % 9) + 1}T14:00:00Z`, status, ...extra,
});

describe("relatório de visitas", () => {
  it("conta quantos imóveis diferentes o cliente visitou, sem repetir o mesmo imóvel", () => {
    const c = contarVisitas([
      visita("ana", "casa-1", "Realizada"), visita("ana", "casa-1", "Realizada"), visita("ana", "casa-2", "Realizada"),
    ]);
    expect(c.realizadas).toBe(3);
    expect(c.imoveisVisitados).toEqual(["casa-1", "casa-2"]);
  });

  it("só conta como visitado o imóvel de visita realizada; a marcada fica como visita marcada", () => {
    const c = contarVisitas([visita("ana", "casa-1", "Realizada"), visita("ana", "casa-2", "Agendada"), visita("ana", "casa-3", "Confirmada")]);
    expect(c.imoveisVisitados).toEqual(["casa-1"]);
    expect(c.imoveisMarcados).toEqual(["casa-1", "casa-2", "casa-3"]);
    expect(c.visitas).toBe(3);
  });

  it("visita cancelada ou com falta do cliente não conta imóvel nem visita", () => {
    const c = contarVisitas([visita("ana", "casa-1", "Cancelada"), visita("ana", "casa-2", "Não compareceu"), visita("ana", "casa-3", "nao_compareceu")]);
    expect(c).toMatchObject({ visitas: 0, realizadas: 0, canceladas: 3, imoveisVisitados: [], imoveisMarcados: [] });
  });

  it("aponta visitas sem imóvel informado", () => {
    expect(contarVisitas([visita("ana", null, "Realizada"), visita("ana", "casa-1")]).semImovel).toBe(1);
  });

  it("separa por cliente e mostra primeiro quem visitou mais imóveis", () => {
    const r = resumirPorCliente([
      visita("ana", "casa-1", "Realizada"),
      visita("bia", "casa-1", "Realizada"), visita("bia", "casa-2", "Realizada", { corretor_id: "douglas" }),
      visita(null, "casa-3", "Realizada", { lead_id: "lead-1" }),
    ]);
    expect(r).toHaveLength(3);
    expect(r[0]!.chave).toBe("conta:bia");
    expect(r.map((c) => c.chave)).toContain("lead:lead-1");
    expect(r[0]).toMatchObject({ id: "bia", tipo: "conta", corretores: ["jorge", "douglas"] });
    expect(r[0]!.imoveisVisitados).toHaveLength(2);
  });

  it("por imóvel, conta visitas válidas e clientes diferentes", () => {
    const r = resumirPorImovel([
      visita("ana", "casa-1", "Realizada"), visita("ana", "casa-1", "Agendada"), visita("bia", "casa-1", "Realizada"),
      visita("bia", "casa-1", "Cancelada"), visita("bia", "casa-2", "Agendada"),
    ]);
    expect(r[0]).toMatchObject({ imovel_id: "casa-1", visitas: 3, realizadas: 2, clientes: 2 });
    expect(r[1]).toMatchObject({ imovel_id: "casa-2", visitas: 1, realizadas: 0, clientes: 1 });
  });
});
