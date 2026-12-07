import { describe, expect, it } from "vitest";
import { perfilParaRelatorio } from "@/lib/usuariosRelatorios";
import { listarResponsaveisFechamentos } from "@/lib/fechamentosResponsaveis";
import { filtrarVendasFechadas, participaDoNegocio, type VendaFechada } from "@/lib/negociosFechados";
import { hasActiveProfile } from "@/lib/userStatus";
import { changeUserStatus } from "../../supabase/functions/_shared/user-status";

const corretorId = "22222222-2222-4222-8222-222222222222";
const cargos = [{ user_id: corretorId, role: "corretor" }];
const vendas: VendaFechada[] = [
  { id: "venda-1", conta_id: "conta-1", imovel_id: "imovel-1", cliente_nome: "Cliente", data_venda: "2026-11-30", valor_venda: 1800000, corretor_id: corretorId, corretor_vendedor_id: corretorId, corretor_captador_id: corretorId },
];

describe("histórico de usuários desativados nos relatórios", () => {
  it("mantém o identificador e os dados do perfil desativado sem mutar o cadastro", () => {
    const perfil = { user_id: corretorId, nome: "Corretor", ativo: false, meta_vgv: 16761904.76 };
    const original = structuredClone(perfil);
    const relatorio = perfilParaRelatorio(perfil);
    expect(relatorio.user_id).toBe(corretorId);
    expect(relatorio.ativo).toBe(false);
    expect(relatorio.meta_vgv).toBe(16761904.76);
    expect(perfil).toEqual(original);
  });

  it("preserva filtros, vendas e valores após desativar, mas mantém o acesso bloqueado", async () => {
    const perfil = { user_id: corretorId, nome: "Corretor", ativo: true };
    const registrosOriginais = structuredClone(vendas);
    let ban: string | undefined;
    await changeUserStatus({
      setActive: async (_id, ativo) => { perfil.ativo = ativo; },
      setAuthBan: async (_id, duration) => { ban = duration; },
    }, corretorId, true, false);

    const perfis = [perfilParaRelatorio(perfil)];
    expect(listarResponsaveisFechamentos(perfis, cargos, []).map((p) => p.user_id)).toEqual([corretorId]);
    const linhas = filtrarVendasFechadas(vendas, "2026-11-01", "2026-11-30")
      .filter((v) => participaDoNegocio(v.corretor_vendedor_id, v.corretor_captador_id, corretorId, "todos"));
    expect(linhas).toHaveLength(1);
    expect(linhas.reduce((total, v) => total + Number(v.valor_venda), 0)).toBe(1800000);
    expect(vendas).toEqual(registrosOriginais);
    expect(hasActiveProfile(perfil)).toBe(false);
    expect(ban).toBe("876000h");
  });
});