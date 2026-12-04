type Perfil = { user_id: string; nome: string; ativo: boolean };
type Cargo = { user_id: string; role: string };
type Fechamento = { conta_responsavel_id?: string | null | undefined; responsavel_nome?: string | null | undefined };

export function listarResponsaveisFechamentos(perfis: Perfil[], cargos: Cargo[], fechamentos: Fechamento[]) {
  const corretores = new Set(cargos.filter((c) => c.role === "corretor").map((c) => c.user_id));
  const nomes = new Map(perfis.map((p) => [p.user_id, p.nome.trim()]));
  const lista = new Map<string, string>();
  perfis.forEach((p) => {
    if (corretores.has(p.user_id)) lista.set(p.user_id, p.nome.trim());
  });
  fechamentos.forEach((f) => {
    if (f.conta_responsavel_id) {
      lista.set(f.conta_responsavel_id, nomes.get(f.conta_responsavel_id) || f.responsavel_nome?.trim() || "Sem nome");
    }
  });
  return [...lista].map(([user_id, nome]) => ({ user_id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}