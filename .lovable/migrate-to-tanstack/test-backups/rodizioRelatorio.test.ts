import { describe, expect, it } from "vitest";
import { resumirRodizio, tipoDaAtribuicao, type AtribuicaoLead } from "@/lib/rodizioRelatorio";

const perfil = (id: string, ordem: number | null, extra: Record<string, unknown> = {}) => ({
  user_id: id, nome: id, ativo: true, chatwoot_agent_id: 1, participa_rodizio: ordem != null, ordem_rodizio: ordem, ...extra,
});
let n = 0;
const atrib = (novo: string | null, motivo: string, anterior: string | null = null, quando = "2026-12-03T19:00:00Z"): AtribuicaoLead => ({
  id: `a${++n}`, lead_id: `l${n}`, corretor_anterior_id: anterior, corretor_novo_id: novo, motivo, created_at: quando,
});

describe("relatório do rodízio de leads", () => {
  const perfis = [perfil("jorge", 1), perfil("douglas", 2), perfil("larissa", null), perfil("rafael", null, { ativo: false })];

  it("mostra todo corretor ativo da fila, mesmo quem ainda não recebeu lead", () => {
    const r = resumirRodizio([atrib("jorge", "rodizio")], perfis);
    expect(r.map((l) => l.user_id)).toEqual(["jorge", "douglas"]);
    expect(r[1]).toMatchObject({ posicao: 2, rodizio: 0, totalRecebido: 0 });
  });

  it("separa rodízio, cliente da carteira, transferência e atribuição manual", () => {
    const r = resumirRodizio(
      [
        atrib("jorge", "rodizio"), atrib("jorge", "rodizio"), atrib("douglas", "rodizio"),
        atrib("douglas", "conta"), atrib("douglas", "transferencia", "jorge"), atrib("jorge", "transferencia"),
      ],
      perfis,
    );
    const jorge = r.find((l) => l.user_id === "jorge")!;
    const douglas = r.find((l) => l.user_id === "douglas")!;
    expect(jorge).toMatchObject({ rodizio: 2, manuais: 1, totalRecebido: 3, repassados: 1 });
    expect(douglas).toMatchObject({ rodizio: 1, conta: 1, transferenciasRecebidas: 1, totalRecebido: 3, repassados: 0 });
    expect(jorge.percentualRodizio).toBeCloseTo(66.67, 1);
    expect(douglas.percentualRodizio).toBeCloseTo(33.33, 1);
  });

  it("mantém no histórico o corretor desativado que recebeu lead no período", () => {
    const r = resumirRodizio([atrib("rafael", "rodizio", null, "2026-12-01T12:00:00Z")], perfis);
    const rafael = r.find((l) => l.user_id === "rafael")!;
    expect(rafael).toMatchObject({ ativo: false, posicao: null, rodizio: 1, ultimoRecebido: "2026-12-01T12:00:00Z" });
    expect(r.map((l) => l.user_id)).toEqual(["jorge", "douglas", "rafael"]);
  });

  it("classifica a troca sem corretor anterior como atribuição manual", () => {
    expect(tipoDaAtribuicao({ motivo: "transferencia", corretor_anterior_id: null })).toBe("manual");
    expect(tipoDaAtribuicao({ motivo: "transferencia", corretor_anterior_id: "x" })).toBe("transferencia");
  });
});
