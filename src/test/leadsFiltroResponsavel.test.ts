import { describe, expect, it } from "vitest";
import { leadDoResponsavel, opcoesResponsaveis, parametrosComResponsavel, responsavelNosParametros } from "@/lib/leads";

const leads = [
  { id: "1", corretor_id: "jorge" },
  { id: "2", corretor_id: "douglas" },
  { id: "3", corretor_id: null },
  { id: "4", corretor_id: "jorge" },
];

const ids = (filtro: string) => leads.filter((l) => leadDoResponsavel(l, filtro)).map((l) => l.id);

describe("filtro por responsável na aba Leads", () => {
  it("todos os responsáveis mostra todos os leads", () => {
    expect(ids("todos")).toEqual(["1", "2", "3", "4"]);
  });

  it("um corretor mostra só os leads dele", () => {
    expect(ids("jorge")).toEqual(["1", "4"]);
    expect(ids("douglas")).toEqual(["2"]);
  });

  it("sem responsável mostra só os leads sem corretor", () => {
    expect(ids("sem")).toEqual(["3"]);
  });

  it("lista cada responsável uma vez, em ordem alfabética", () => {
    expect(opcoesResponsaveis(leads, { jorge: "Jorge", douglas: "Douglas" })).toEqual([
      { id: "douglas", nome: "Douglas" },
      { id: "jorge", nome: "Jorge" },
    ]);
  });

  it("recupera o corretor selecionado no endereço ao voltar do lead", () => {
    const params = parametrosComResponsavel(new URLSearchParams(), "jorge");
    expect(params.get("responsavel")).toBe("jorge");
    expect(responsavelNosParametros(params)).toBe("jorge");
  });

  it("também preserva a seleção de leads sem responsável", () => {
    const params = parametrosComResponsavel(new URLSearchParams(), "sem");
    expect(responsavelNosParametros(params)).toBe("sem");
  });

  it("volta a todos sem apagar os demais filtros do endereço", () => {
    const params = parametrosComResponsavel(new URLSearchParams("periodo=7&responsavel=jorge"), "todos");
    expect(params.has("responsavel")).toBe(false);
    expect(params.get("periodo")).toBe("7");
    expect(responsavelNosParametros(params)).toBe("todos");
  });
});
