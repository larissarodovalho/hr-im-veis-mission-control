import { describe, expect, it } from "vitest";
import { leadDoResponsavel, opcoesResponsaveis } from "@/lib/leads";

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
});
