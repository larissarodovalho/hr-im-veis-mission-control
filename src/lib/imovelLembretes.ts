import { todayCRM } from "@/lib/datetime";

/** Título padrão do lembrete de conferir com o proprietário se o imóvel segue disponível. */
export const TITULO_LEMBRETE_DISPONIBILIDADE = "Conferir disponibilidade com o proprietário";

export const PRAZOS_LEMBRETE = [15, 30, 60, 90] as const;

/** "HR-0123 · Casa no Jardim Maringá" — como o imóvel aparece ao lado da tarefa. */
export function rotuloImovel(imovel: { codigo?: string | null; titulo?: string | null } | null | undefined): string {
  return [imovel?.codigo, imovel?.titulo].filter(Boolean).join(" · ");
}

/** Dia do lembrete, `dias` depois de hoje em Cuiabá, às 9h (valor de datetime-local no relógio de Cuiabá). */
export function prazoLembrete(dias: number, hoje: string = todayCRM()): string {
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return `${d.toISOString().slice(0, 10)}T09:00`;
}

/** O lembrete sempre vai para o corretor captador do imóvel; sem captador ativo ou sem data, não é criado. */
export function validarLembrete(l: { captadorId?: string | null; captadorAtivo?: boolean; prazo?: string | null }): string | null {
  if (!l.captadorId) return "Defina o corretor captador do imóvel e salve antes de criar o lembrete.";
  if (l.captadorAtivo === false) return "O corretor captador deste imóvel está desativado. Escolha outro captador e salve o imóvel.";
  if (!l.prazo) return "Informe a data do lembrete.";
  return null;
}
