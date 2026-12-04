export type PerfilRelatorio = {
  user_id: string;
  nome: string;
  ativo: boolean;
  nome_original: string;
};

/** Report labels never determine access or change the recorded assignee. */
export function perfilParaRelatorio<T extends { user_id: string; nome: string | null; ativo: boolean }>(perfil: T) {
  const nome = perfil.nome?.trim() || "Sem nome";
  return {
    ...perfil,
    nome_original: nome,
    nome: perfil.ativo === false ? `${nome} (Desativado)` : nome,
  };
}

/** Legacy RPCs sometimes expose only a name; don't guess when names collide. */
export function criarRotuloResponsavel(perfis: PerfilRelatorio[]) {
  const porId = new Map(perfis.map((p) => [p.user_id, p.nome]));
  const porNome = new Map<string, string[]>();
  perfis.forEach((p) => {
    const nomes = porNome.get(p.nome_original) ?? [];
    porNome.set(p.nome_original, [...nomes, p.nome]);
  });
  return (nome: string, userId?: string | null) => {
    if (userId) return porId.get(userId) ?? nome;
    const candidatos = porNome.get(nome.trim());
    return candidatos?.length === 1 ? (candidatos[0] ?? nome) : nome;
  };
}