import { useMemo } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import Papa from "papaparse";
import { Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useReportsPeriod } from "@/hooks/useReportsPeriod";
import { rotuloImovel } from "@/hooks/useImoveisOpcoes";
import { consultarPerfisRelatorios } from "@/lib/consultarPerfisRelatorios";
import { fmtDate, fmtDateTime } from "@/lib/datetime";
import { safeRows } from "@/lib/csvSafe";
import { contarVisitas, resumirPorCliente, resumirPorImovel, type VisitaRel } from "@/lib/visitasRelatorio";

async function emLotes<T>(ids: string[], buscar: (lote: string[]) => PromiseLike<{ data: T[] | null; error: any }>) {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await buscar(ids.slice(i, i + 200));
    if (error) throw error;
    out.push(...(data ?? []));
  }
  return out;
}

async function carregar(inicioISO: string, fimISO: string) {
  const visitas: VisitaRel[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("visitas")
      .select("id, conta_id, lead_id, imovel_id, corretor_id, data_visita, status")
      .gte("data_visita", inicioISO).lte("data_visita", fimISO)
      .order("data_visita", { ascending: false }).order("id")
      .range(from, from + 999);
    if (error) throw error;
    visitas.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const unicos = (campo: "conta_id" | "lead_id" | "imovel_id") => [...new Set(visitas.map((v) => v[campo]).filter(Boolean) as string[])];
  const [contas, leads, imoveis, perfis] = await Promise.all([
    emLotes(unicos("conta_id"), (l) => supabase.from("contas").select("id, nome").in("id", l)),
    emLotes(unicos("lead_id"), (l) => supabase.from("leads").select("id, nome").in("id", l)),
    emLotes(unicos("imovel_id"), (l) => supabase.from("imoveis").select("id, codigo, titulo").in("id", l)),
    consultarPerfisRelatorios(),
  ]);
  if (perfis.error) throw perfis.error;
  return { visitas, contas, leads, imoveis, perfis: perfis.data ?? [] };
}

export default function VisitasReport() {
  const { inicioISO, fimISO, label, refreshKey } = useReportsPeriod();
  const [params, setParams] = useSearchParams();
  const corretor = params.get("visitas_corretor") ?? "todos";
  const definirCorretor = (valor: string) =>
    setParams((anterior) => {
      const novo = new URLSearchParams(anterior);
      if (valor === "todos") novo.delete("visitas_corretor"); else novo.set("visitas_corretor", valor);
      return novo;
    }, { replace: true });

  const { data, isLoading, error } = useQuery({
    queryKey: ["relatorio-visitas", inicioISO, fimISO, refreshKey],
    queryFn: () => carregar(inicioISO, fimISO),
    placeholderData: (anterior) => anterior,
  });

  const nomes = useMemo(() => {
    const perfis = new Map((data?.perfis ?? []).map((p: any) => [p.user_id, p.nome as string]));
    const contas = new Map((data?.contas ?? []).map((c) => [c.id, c.nome]));
    const leads = new Map((data?.leads ?? []).map((l) => [l.id, l.nome]));
    const imoveis = new Map((data?.imoveis ?? []).map((i) => [i.id, rotuloImovel(i)]));
    return {
      corretor: (id: string | null) => (id ? perfis.get(id) ?? "Usuário removido" : "—"),
      cliente: (tipo: "conta" | "lead", id: string) => (tipo === "conta" ? contas.get(id) : leads.get(id)) ?? "Cliente sem acesso",
      imovel: (id: string) => imoveis.get(id) ?? "Imóvel removido",
    };
  }, [data]);

  const corretores = useMemo(
    () => [...new Set((data?.visitas ?? []).map((v) => v.corretor_id).filter(Boolean) as string[])]
      .map((id) => ({ id, nome: nomes.corretor(id) })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [data, nomes],
  );

  const visitas = useMemo(
    () => (data?.visitas ?? []).filter((v) => corretor === "todos" || v.corretor_id === corretor),
    [data, corretor],
  );
  const total = useMemo(() => contarVisitas(visitas), [visitas]);
  const clientes = useMemo(() => resumirPorCliente(visitas), [visitas]);
  const porImovel = useMemo(() => resumirPorImovel(visitas), [visitas]);

  const exportar = () => {
    const rows = visitas.map((v) => ({
      "Data": fmtDateTime(v.data_visita),
      "Cliente": v.conta_id ? nomes.cliente("conta", v.conta_id) : v.lead_id ? nomes.cliente("lead", v.lead_id) : "",
      "Imóvel": v.imovel_id ? nomes.imovel(v.imovel_id) : "Não informado",
      "Corretor": nomes.corretor(v.corretor_id),
      "Situação": v.status ?? "",
    }));
    const csv = Papa.unparse(safeRows(rows), { delimiter: ";" });
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
    const el = document.createElement("a"); el.href = url; el.download = `visitas-${label.replace("/", "-")}.csv`; el.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <Card className="p-8 flex items-center justify-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando visitas…</Card>;
  }
  if (error) {
    return <Card className="p-6 text-sm text-destructive">Não foi possível carregar as visitas: {(error as Error).message}</Card>;
  }

  const cartoes = [
    { titulo: "Visitas no período", valor: total.visitas, dica: "Marcadas ou realizadas, sem contar canceladas e faltas" },
    { titulo: "Visitas realizadas", valor: total.realizadas, dica: "Visitas com situação Realizada" },
    { titulo: "Clientes com visita", valor: clientes.filter((c) => c.visitas > 0).length, dica: "Clientes diferentes atendidos em visita" },
    { titulo: "Imóveis visitados", valor: total.imoveisVisitados.length, dica: "Imóveis diferentes em visitas realizadas" },
    { titulo: "Visitas sem imóvel", valor: total.semImovel, dica: "Sem imóvel informado — edite a visita na conta para vincular" },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Select value={corretor} onValueChange={definirCorretor}>
          <SelectTrigger className="w-[240px] h-9" aria-label="Corretor"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os corretores</SelectItem>
            {corretores.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" className="h-9" disabled={!visitas.length} onClick={exportar}>
          <Download className="h-4 w-4 mr-1" /> Baixar CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {cartoes.map((c) => (
          <Card key={c.titulo} className="p-4">
            <p className="text-xs text-muted-foreground">{c.titulo}</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">{c.valor}</p>
            <p className="text-xs text-muted-foreground mt-1">{c.dica}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 md:p-6">
        <h2 className="font-semibold">Imóveis visitados por cliente — {label}</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Um imóvel conta como visitado quando a visita está marcada como Realizada. O mesmo imóvel visitado duas vezes conta uma vez só.
        </p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Corretor</TableHead>
                <TableHead className="text-right">Visitas</TableHead>
                <TableHead className="text-right">Realizadas</TableHead>
                <TableHead className="text-right">Imóveis visitados</TableHead>
                <TableHead>Quais imóveis</TableHead>
                <TableHead>Última visita</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientes.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhuma visita no período.</TableCell></TableRow>
              )}
              {clientes.map((c) => (
                <TableRow key={c.chave}>
                  <TableCell className="font-medium whitespace-nowrap">
                    <Link to={c.tipo === "conta" ? `/crm/contas/${c.id}` : `/crm/leads/${c.id}`} className="hover:underline">
                      {nomes.cliente(c.tipo, c.id)}
                    </Link>
                    {c.tipo === "lead" && <Badge variant="outline" className="ml-2 text-[10px]">Lead</Badge>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{c.corretores.map(nomes.corretor).join(", ") || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.visitas}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.realizadas}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{c.imoveisVisitados.length}</TableCell>
                  <TableCell className="min-w-[260px]">
                    <div className="flex flex-wrap gap-1">
                      {c.imoveisMarcados.map((id) => (
                        <Badge key={id} variant={c.imoveisVisitados.includes(id) ? "secondary" : "outline"} className="font-normal">
                          {nomes.imovel(id)}{!c.imoveisVisitados.includes(id) && " · marcada"}
                        </Badge>
                      ))}
                      {c.semImovel > 0 && <span className="text-xs text-amber-700">{c.semImovel} sem imóvel informado</span>}
                      {c.imoveisMarcados.length === 0 && c.semImovel === 0 && <span className="text-xs text-muted-foreground">—</span>}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(c.ultimaVisita)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4 md:p-6">
        <h2 className="font-semibold mb-4">Visitas por imóvel — {label}</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Imóvel</TableHead>
                <TableHead className="text-right">Visitas</TableHead>
                <TableHead className="text-right">Realizadas</TableHead>
                <TableHead className="text-right">Clientes diferentes</TableHead>
                <TableHead>Última visita</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {porImovel.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Nenhuma visita com imóvel informado no período.</TableCell></TableRow>
              )}
              {porImovel.map((i) => (
                <TableRow key={i.imovel_id}>
                  <TableCell className="font-medium">{nomes.imovel(i.imovel_id)}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.visitas}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.realizadas}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.clientes}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(i.ultimaVisita)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
