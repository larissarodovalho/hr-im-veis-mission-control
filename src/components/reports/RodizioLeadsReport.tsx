import { useMemo } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import Papa from "papaparse";
import { Download, Loader2, Repeat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useReportsPeriod } from "@/hooks/useReportsPeriod";
import { fmtDateTime } from "@/lib/datetime";
import { safeRows } from "@/lib/csvSafe";
import { stageLabel } from "@/lib/leads";
import { proximoDoRodizio, type CorretorRodizio } from "@/lib/chatwoot";
import {
  resumirRodizio, tipoDaAtribuicao, TIPO_ATRIBUICAO_LABEL,
  type AtribuicaoLead, type TipoAtribuicao,
} from "@/lib/rodizioRelatorio";

type Perfil = CorretorRodizio;
type LeadRef = { id: string; nome: string | null; telefone: string | null; etapa_funil: string | null; corretor_id: string | null };

async function carregar(inicioISO: string, fimISO: string) {
  const atribuicoes: AtribuicaoLead[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("lead_atribuicoes")
      .select("id, lead_id, corretor_anterior_id, corretor_novo_id, motivo, created_at")
      .gte("created_at", inicioISO).lte("created_at", fimISO)
      .order("created_at", { ascending: false }).order("id")
      .range(from, from + 999);
    if (error) throw error;
    atribuicoes.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  const leadIds = [...new Set(atribuicoes.map((a) => a.lead_id))];
  const leads: LeadRef[] = [];
  for (let i = 0; i < leadIds.length; i += 200) {
    const { data, error } = await supabase
      .from("leads").select("id, nome, telefone, etapa_funil, corretor_id").in("id", leadIds.slice(i, i + 200));
    if (error) throw error;
    leads.push(...(data ?? []));
  }

  // Inclui desativados: o relatório é histórico.
  const [perfis, estado] = await Promise.all([
    supabase.from("profiles").select("user_id, nome, ativo, chatwoot_agent_id, participa_rodizio, ordem_rodizio"),
    supabase.from("chatwoot_rodizio_estado").select("ultimo_corretor_id, ultima_ordem").eq("id", 1).maybeSingle(),
  ]);
  if (perfis.error) throw perfis.error;
  if (estado.error) throw estado.error;
  return { atribuicoes, leads, perfis: (perfis.data ?? []) as Perfil[], estado: estado.data };
}

const TIPOS = Object.keys(TIPO_ATRIBUICAO_LABEL) as TipoAtribuicao[];

export default function RodizioLeadsReport() {
  const { inicioISO, fimISO, label, refreshKey } = useReportsPeriod();
  const [params, setParams] = useSearchParams();
  const corretor = params.get("rodizio_corretor") ?? "todos";
  const tipo = params.get("rodizio_tipo") ?? "todos";
  const definir = (chave: string, valor: string) =>
    setParams((anterior) => {
      const novo = new URLSearchParams(anterior);
      if (valor === "todos") novo.delete(chave); else novo.set(chave, valor);
      return novo;
    }, { replace: true });

  const { data, isLoading, error } = useQuery({
    queryKey: ["relatorio-rodizio-leads", inicioISO, fimISO, refreshKey],
    queryFn: () => carregar(inicioISO, fimISO),
    placeholderData: (anterior) => anterior,
  });

  const nome = useMemo(() => {
    const m = new Map((data?.perfis ?? []).map((p) => [p.user_id, `${p.nome?.trim() || "Sem nome"}${p.ativo === false ? " (Desativado)" : ""}`]));
    return (id: string | null) => (id ? m.get(id) ?? "Usuário removido" : "—");
  }, [data]);

  const resumo = useMemo(() => resumirRodizio(data?.atribuicoes ?? [], data?.perfis ?? []), [data]);
  const leads = useMemo(() => new Map((data?.leads ?? []).map((l) => [l.id, l])), [data]);
  const proximo = data ? proximoDoRodizio(data.perfis, data.estado?.ultimo_corretor_id ?? null, data.estado?.ultima_ordem ?? null) : null;

  const totais = useMemo(() => {
    const t = { rodizio: 0, conta: 0, transferencia: 0, manual: 0 };
    (data?.atribuicoes ?? []).forEach((a) => { if (a.corretor_novo_id) t[tipoDaAtribuicao(a)] += 1; });
    return t;
  }, [data]);

  const linhas = useMemo(
    () =>
      (data?.atribuicoes ?? [])
        .filter((a) => a.corretor_novo_id)
        .map((a) => ({ a, tipo: tipoDaAtribuicao(a), lead: leads.get(a.lead_id) }))
        .filter((l) => (corretor === "todos" || l.a.corretor_novo_id === corretor) && (tipo === "todos" || l.tipo === tipo)),
    [data, leads, corretor, tipo],
  );

  const exportar = () => {
    const rows = linhas.map(({ a, tipo: t, lead }) => ({
      "Data": fmtDateTime(a.created_at),
      "Lead": lead?.nome ?? "",
      "Telefone": lead?.telefone ?? "",
      "Passado para": nome(a.corretor_novo_id),
      "Como chegou": TIPO_ATRIBUICAO_LABEL[t],
      "Estava com": a.corretor_anterior_id ? nome(a.corretor_anterior_id) : "",
      "Etapa atual": lead ? stageLabel(lead.etapa_funil) : "",
      "Corretor atual": lead ? nome(lead.corretor_id) : "",
    }));
    const csv = Papa.unparse(safeRows(rows), { delimiter: ";" });
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
    const el = document.createElement("a"); el.href = url; el.download = `rodizio-leads-${label.replace("/", "-")}.csv`; el.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <Card className="p-8 flex items-center justify-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando rodízio…</Card>;
  }
  if (error) {
    return <Card className="p-6 text-sm text-destructive">Não foi possível carregar o rodízio: {(error as Error).message}</Card>;
  }

  const cartoes = [
    { titulo: "Distribuídos pelo rodízio", valor: totais.rodizio, dica: "Contatos novos do WhatsApp entregues na vez de cada corretor" },
    { titulo: "Direto ao corretor do cliente", valor: totais.conta, dica: "Quem já era cliente foi para o próprio corretor, sem gastar a vez" },
    { titulo: "Transferências", valor: totais.transferencia, dica: "Leads passados de um corretor para outro" },
    { titulo: "Atribuições manuais", valor: totais.manual, dica: "Leads sem corretor entregues manualmente" },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {cartoes.map((c) => (
          <Card key={c.titulo} className="p-4">
            <p className="text-xs text-muted-foreground">{c.titulo}</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">{c.valor}</p>
            <p className="text-xs text-muted-foreground mt-1">{c.dica}</p>
          </Card>
        ))}
        <Card className="p-4 col-span-2 lg:col-span-1 border-primary/40">
          <p className="text-xs text-muted-foreground flex items-center gap-1"><Repeat className="h-3 w-3" /> Próximo da fila</p>
          <p className="text-lg font-semibold mt-1 truncate">{proximo ? proximo.nome?.trim() || "Sem nome" : "Fila vazia"}</p>
          <p className="text-xs text-muted-foreground mt-1">Recebe o próximo contato novo do WhatsApp</p>
        </Card>
      </div>

      <Card className="p-4 md:p-6">
        <h2 className="font-semibold">Leads passados para cada corretor — {label}</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Todos os corretores ativos da fila aparecem, mesmo sem ter recebido lead no período.
        </p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fila</TableHead>
                <TableHead>Corretor</TableHead>
                <TableHead className="text-right">Pelo rodízio</TableHead>
                <TableHead className="text-right">% do rodízio</TableHead>
                <TableHead className="text-right">Já era cliente</TableHead>
                <TableHead className="text-right">Transferidos para ele</TableHead>
                <TableHead className="text-right">Manuais</TableHead>
                <TableHead className="text-right">Total recebido</TableHead>
                <TableHead className="text-right">Passou adiante</TableHead>
                <TableHead>Último recebido</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resumo.length === 0 && (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Nenhum corretor na fila do rodízio.</TableCell></TableRow>
              )}
              {resumo.map((r) => (
                <TableRow key={r.user_id}>
                  <TableCell>
                    {r.posicao != null
                      ? <Badge variant="secondary" className="tabular-nums">{r.posicao}º</Badge>
                      : <span className="text-xs text-muted-foreground">Fora</span>}
                  </TableCell>
                  <TableCell className="font-medium whitespace-nowrap">
                    {r.nome}{!r.ativo && <span className="text-muted-foreground font-normal"> (Desativado)</span>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{r.rodizio}</TableCell>
                  <TableCell className="text-right tabular-nums">{totais.rodizio ? `${r.percentualRodizio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.conta}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.transferenciasRecebidas}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.manuais}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{r.totalRecebido}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.repassados}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDateTime(r.ultimoRecebido)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold">Leads distribuídos ({linhas.length})</h2>
          <div className="flex flex-wrap gap-2">
            <Select value={corretor} onValueChange={(v) => definir("rodizio_corretor", v)}>
              <SelectTrigger className="w-[220px] h-9" aria-label="Corretor"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os corretores</SelectItem>
                {resumo.map((r) => (
                  <SelectItem key={r.user_id} value={r.user_id}>{r.nome}{!r.ativo ? " (Desativado)" : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={tipo} onValueChange={(v) => definir("rodizio_tipo", v)}>
              <SelectTrigger className="w-[220px] h-9" aria-label="Como chegou"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas as formas</SelectItem>
                {TIPOS.map((t) => <SelectItem key={t} value={t}>{TIPO_ATRIBUICAO_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" className="h-9" disabled={!linhas.length} onClick={exportar}>
              <Download className="h-4 w-4 mr-1" /> Baixar CSV
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead>Passado para</TableHead>
                <TableHead>Como chegou</TableHead>
                <TableHead>Estava com</TableHead>
                <TableHead>Etapa atual</TableHead>
                <TableHead>Corretor atual</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum lead distribuído neste período.</TableCell></TableRow>
              )}
              {linhas.map(({ a, tipo: t, lead }) => (
                <TableRow key={a.id}>
                  <TableCell className="whitespace-nowrap">{fmtDateTime(a.created_at)}</TableCell>
                  <TableCell>
                    {lead
                      ? <Link to={`/crm/leads/${lead.id}`} className="font-medium text-primary hover:underline">{lead.nome?.trim() || "Sem nome"}</Link>
                      : <span className="text-muted-foreground">Lead removido</span>}
                    {lead?.telefone && <p className="text-xs text-muted-foreground">{lead.telefone}</p>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{nome(a.corretor_novo_id)}</TableCell>
                  <TableCell><Badge variant={t === "rodizio" ? "default" : "secondary"}>{TIPO_ATRIBUICAO_LABEL[t]}</Badge></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{nome(a.corretor_anterior_id)}</TableCell>
                  <TableCell className="whitespace-nowrap">{lead ? stageLabel(lead.etapa_funil) : "—"}</TableCell>
                  <TableCell className="whitespace-nowrap">{lead ? nome(lead.corretor_id) : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
