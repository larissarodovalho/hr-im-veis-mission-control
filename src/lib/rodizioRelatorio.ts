import { filaDoRodizio, type CorretorRodizio } from "@/lib/chatwoot";

export type AtribuicaoLead = {
  id: string;
  lead_id: string;
  corretor_anterior_id: string | null;
  corretor_novo_id: string | null;
  motivo: string;
  created_at: string;
};

export type TipoAtribuicao = "rodizio" | "conta" | "transferencia" | "manual";

export const TIPO_ATRIBUICAO_LABEL: Record<TipoAtribuicao, string> = {
  rodizio: "Rodízio",
  conta: "Já era cliente do corretor",
  transferencia: "Transferência",
  manual: "Atribuição manual",
};

/** Como o lead chegou ao corretor: troca sem corretor anterior é atribuição manual, não transferência. */
export function tipoDaAtribuicao(a: Pick<AtribuicaoLead, "motivo" | "corretor_anterior_id">): TipoAtribuicao {
  if (a.motivo === "rodizio" || a.motivo === "conta") return a.motivo;
  return a.corretor_anterior_id ? "transferencia" : "manual";
}

export type ResumoRodizioCorretor = {
  user_id: string;
  nome: string;
  ativo: boolean;
  /** Posição na fila (1º, 2º...) ou null quando está fora do rodízio. */
  posicao: number | null;
  rodizio: number;
  conta: number;
  transferenciasRecebidas: number;
  manuais: number;
  totalRecebido: number;
  /** Leads que estavam com ele e foram passados adiante. */
  repassados: number;
  /** Parte dele no total distribuído pelo rodízio (0–100). */
  percentualRodizio: number;
  ultimoRecebido: string | null;
};

type PerfilRodizio = CorretorRodizio & { nome: string | null };

/**
 * Resumo por corretor. Aparecem todos os que estão na fila do rodízio (mesmo sem
 * receber nada) e qualquer pessoa que recebeu ou repassou lead no período — inclusive
 * usuários desativados, para o histórico não mudar.
 */
export function resumirRodizio(atribuicoes: AtribuicaoLead[], perfis: PerfilRodizio[]): ResumoRodizioCorretor[] {
  const fila = filaDoRodizio(perfis);
  const porId = new Map(perfis.map((p) => [p.user_id, p]));
  const linhas = new Map<string, ResumoRodizioCorretor>();
  const linha = (userId: string) => {
    let l = linhas.get(userId);
    if (!l) {
      const p = porId.get(userId);
      const pos = fila.findIndex((f) => f.user_id === userId);
      l = {
        user_id: userId,
        nome: p?.nome?.trim() || "Usuário removido",
        ativo: p?.ativo ?? false,
        posicao: pos >= 0 ? pos + 1 : null,
        rodizio: 0, conta: 0, transferenciasRecebidas: 0, manuais: 0,
        totalRecebido: 0, repassados: 0, percentualRodizio: 0, ultimoRecebido: null,
      };
      linhas.set(userId, l);
    }
    return l;
  };

  fila.forEach((f) => linha(f.user_id));

  let totalRodizio = 0;
  for (const a of atribuicoes) {
    if (a.corretor_anterior_id && a.corretor_anterior_id !== a.corretor_novo_id) linha(a.corretor_anterior_id).repassados += 1;
    if (!a.corretor_novo_id) continue;
    const l = linha(a.corretor_novo_id);
    const tipo = tipoDaAtribuicao(a);
    if (tipo === "rodizio") { l.rodizio += 1; totalRodizio += 1; }
    else if (tipo === "conta") l.conta += 1;
    else if (tipo === "transferencia") l.transferenciasRecebidas += 1;
    else l.manuais += 1;
    l.totalRecebido += 1;
    if (!l.ultimoRecebido || a.created_at > l.ultimoRecebido) l.ultimoRecebido = a.created_at;
  }

  return [...linhas.values()]
    .map((l) => ({ ...l, percentualRodizio: totalRodizio ? (l.rodizio / totalRodizio) * 100 : 0 }))
    .sort(
      (a, b) =>
        (a.posicao ?? Number.MAX_SAFE_INTEGER) - (b.posicao ?? Number.MAX_SAFE_INTEGER) ||
        b.totalRecebido - a.totalRecebido ||
        a.nome.localeCompare(b.nome),
    );
}
