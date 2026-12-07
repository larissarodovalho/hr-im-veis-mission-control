import { describe, expect, it } from "vitest";
import { listarResponsaveisFechamentos } from "@/lib/fechamentosResponsaveis";

const perfis = [
  { user_id: "douglas", nome: "Douglas Torres", ativo: true },
  { user_id: "gabriele", nome: "Gabriele Nunes", ativo: true },
  { user_id: "jorge", nome: "Jorge Paulo Teixeira ", ativo: true },
  { user_id: "rafael", nome: "Rafael Filimberti", ativo: true },
  { user_id: "hans", nome: "Hans Rodovalho", ativo: true },
  { user_id: "antigo", nome: "Corretor desativado", ativo: false },
];
const cargos = perfis.map((p) => ({ user_id: p.user_id, role: p.user_id === "hans" ? "admin" : "corretor" }));

describe("responsáveis em Negócios fechados", () => {
  it("inclui corretores ativos e desativados mesmo sem fechamentos", () => {
    expect(listarResponsaveisFechamentos(perfis, cargos, []).map((p) => p.nome)).toEqual([
      "Corretor desativado", "Douglas Torres", "Gabriele Nunes", "Jorge Paulo Teixeira", "Rafael Filimberti",
    ]);
  });

  it("mantém Hans e responsáveis desativados que têm fechamentos", () => {
    expect(listarResponsaveisFechamentos(perfis, cargos, [
      { conta_responsavel_id: "hans" }, { conta_responsavel_id: "antigo" },
    ]).map((p) => p.user_id)).toEqual(["antigo", "douglas", "gabriele", "hans", "jorge", "rafael"]);
  });

  it("não duplica corretor com vários cargos e fechamentos", () => {
    const lista = listarResponsaveisFechamentos(perfis, [...cargos, { user_id: "gabriele", role: "gestor" }], [
      { conta_responsavel_id: "gabriele" }, { conta_responsavel_id: "gabriele" },
    ]);
    expect(lista.filter((p) => p.user_id === "gabriele")).toHaveLength(1);
  });

  it("desativar Rafael não altera suas opções em nenhum período", () => {
    const desativados = perfis.map((p) => p.user_id === "rafael" ? { ...p, ativo: false } : p);
    expect(listarResponsaveisFechamentos(desativados, cargos, [])).toEqual(listarResponsaveisFechamentos(perfis, cargos, []));
    const registros = [{ conta_responsavel_id: "rafael" }, { conta_responsavel_id: "rafael" }];
    expect(listarResponsaveisFechamentos(desativados, cargos, registros).filter((p) => p.user_id === "rafael")).toHaveLength(1);
  });
});