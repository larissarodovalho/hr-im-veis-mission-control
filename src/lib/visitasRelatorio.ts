// Regras do relatório de visitas: quais visitas contam e quantos imóveis cada cliente visitou.
// "Imóvel visitado" = imóvel de uma visita marcada como Realizada.
// "Imóvel com visita marcada" = imóvel de qualquer visita que não foi cancelada nem teve falta.

export type VisitaRel = {
  id: string;
  conta_id: string | null;
  lead_id: string | null;
  imovel_id: string | null;
  corretor_id: string | null;
  data_visita: string;
  status: string | null;
};

export const STATUS_VISITA = ["Agendada", "Confirmada", "Realizada", "Reagendada", "Cancelada", "Não compareceu"] as const;

const norm = (s: string | null | undefined) =>
  (s ?? "agendada").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s_]+/g, " ").trim();

export const visitaRealizada = (status: string | null | undefined) => norm(status) === "realizada";

/** Visita que não aconteceu: cancelada ou cliente não compareceu. */
export const visitaPerdida = (status: string | null | undefined) =>
  ["cancelada", "nao compareceu"].includes(norm(status));

export type ContagemVisitas = {
  /** Visitas que não foram canceladas nem tiveram falta. */
  visitas: number;
  realizadas: number;
  canceladas: number;
  /** Visitas válidas sem imóvel informado. */
  semImovel: number;
  /** Imóveis diferentes em visitas realizadas. */
  imoveisVisitados: string[];
  /** Imóveis diferentes em visitas válidas (realizadas ou ainda marcadas). */
  imoveisMarcados: string[];
};

export function contarVisitas(visitas: Pick<VisitaRel, "imovel_id" | "status">[]): ContagemVisitas {
  const visitados = new Set<string>();
  const marcados = new Set<string>();
  let validas = 0, realizadas = 0, canceladas = 0, semImovel = 0;
  for (const v of visitas) {
    if (visitaPerdida(v.status)) { canceladas += 1; continue; }
    validas += 1;
    if (!v.imovel_id) semImovel += 1; else marcados.add(v.imovel_id);
    if (visitaRealizada(v.status)) {
      realizadas += 1;
      if (v.imovel_id) visitados.add(v.imovel_id);
    }
  }
  return { visitas: validas, realizadas, canceladas, semImovel, imoveisVisitados: [...visitados], imoveisMarcados: [...marcados] };
}

export type ClienteVisitas = ContagemVisitas & {
  chave: string;
  tipo: "conta" | "lead";
  id: string;
  corretores: string[];
  ultimaVisita: string;
};

/** Um cliente por conta; visitas ligadas só a um lead ficam no lead. */
export function resumirPorCliente(visitas: VisitaRel[]): ClienteVisitas[] {
  const grupos = new Map<string, VisitaRel[]>();
  for (const v of visitas) {
    const chave = v.conta_id ? `conta:${v.conta_id}` : v.lead_id ? `lead:${v.lead_id}` : null;
    if (!chave) continue;
    grupos.set(chave, [...(grupos.get(chave) ?? []), v]);
  }
  return [...grupos.entries()]
    .map(([chave, lista]) => {
      const [tipo, id] = chave.split(":") as ["conta" | "lead", string];
      return {
        chave, tipo, id,
        ...contarVisitas(lista),
        corretores: [...new Set(lista.map((v) => v.corretor_id).filter(Boolean) as string[])],
        ultimaVisita: lista.reduce((m, v) => (v.data_visita > m ? v.data_visita : m), ""),
      };
    })
    .sort((a, b) => b.imoveisVisitados.length - a.imoveisVisitados.length || b.visitas - a.visitas || b.ultimaVisita.localeCompare(a.ultimaVisita));
}

export type ImovelVisitas = {
  imovel_id: string;
  visitas: number;
  realizadas: number;
  /** Clientes diferentes com visita válida ao imóvel. */
  clientes: number;
  ultimaVisita: string;
};

export function resumirPorImovel(visitas: VisitaRel[]): ImovelVisitas[] {
  const grupos = new Map<string, VisitaRel[]>();
  for (const v of visitas) {
    if (!v.imovel_id || visitaPerdida(v.status)) continue;
    grupos.set(v.imovel_id, [...(grupos.get(v.imovel_id) ?? []), v]);
  }
  return [...grupos.entries()]
    .map(([imovel_id, lista]) => ({
      imovel_id,
      visitas: lista.length,
      realizadas: lista.filter((v) => visitaRealizada(v.status)).length,
      clientes: new Set(lista.map((v) => v.conta_id ?? v.lead_id).filter(Boolean)).size,
      ultimaVisita: lista.reduce((m, v) => (v.data_visita > m ? v.data_visita : m), ""),
    }))
    .sort((a, b) => b.visitas - a.visitas || b.ultimaVisita.localeCompare(a.ultimaVisita));
}
