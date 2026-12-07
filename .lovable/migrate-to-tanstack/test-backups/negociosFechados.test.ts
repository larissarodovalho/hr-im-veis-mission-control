import { describe, expect, it } from "vitest";
import { filtrarVendasFechadas, participaDoNegocio, type VendaFechada } from "@/lib/negociosFechados";

const vendas: VendaFechada[] = [
  ["cassio", 1800000, "2026-01-30T02:10:00Z", "rafael", "hans"],
  ["dino", 1322000, "2026-03-03T17:02:00Z", "rafael", "hans"],
  ["fabiana", 3200000, "2026-04-09T01:11:00Z", "rafael", "hans"],
  ["ricardo", 3200000, "2026-06-14T17:45:00Z", "hans", "rafael"],
  ["alessandra", 860000, "2026-07-17T22:00:00Z", "rafael", "rafael"],
].map(([id, valor, data, vendedor, captador]) => ({
  id: String(id), valor_venda: Number(valor), data_venda: String(data),
  corretor_vendedor_id: String(vendedor), corretor_captador_id: String(captador),
  conta_id: null, imovel_id: null, cliente_nome: String(id), corretor_id: String(vendedor),
}));

describe("vendas reais em Negócios fechados", () => {
  it("mostra as quatro vendas de Rafael como vendedor com total de R$ 7.182.000", () => {
    const rows = vendas.filter((v) => participaDoNegocio(v.corretor_vendedor_id, v.corretor_captador_id, "rafael", "vendedor"));
    expect(rows).toHaveLength(4);
    expect(rows.reduce((s, v) => s + Number(v.valor_venda), 0)).toBe(7182000);
  });
  it("inclui a captação de Ricardo sem duplicar Alessandra em todas as participações", () => {
    const rows = vendas.filter((v) => participaDoNegocio(v.corretor_vendedor_id, v.corretor_captador_id, "rafael", "todos"));
    expect(rows).toHaveLength(5);
    expect(rows.reduce((s, v) => s + Number(v.valor_venda), 0)).toBe(10382000);
    expect(vendas.filter((v) => participaDoNegocio(v.corretor_vendedor_id, v.corretor_captador_id, "rafael", "captador"))).toHaveLength(2);
  });
  it("filtra a data no fuso do CRM, inclusive virada do dia", () => {
    expect(filtrarVendasFechadas(vendas, "2026-01-29", "2026-01-29").map((v) => v.id)).toEqual(["cassio"]);
    expect(filtrarVendasFechadas(vendas, "2026-01-30", "2026-01-30")).toEqual([]);
  });
});