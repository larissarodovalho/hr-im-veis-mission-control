import { consultarPerfisRelatorios } from "@/lib/consultarPerfisRelatorios";
import { dayKeyCRM } from "@/lib/datetime";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SearchableSelect from "@/components/SearchableSelect";
import NovaVendaDialog from "@/components/imoveis/NovaVendaDialog";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, TrendingUp, Coins, Building2, BarChart3 } from "lucide-react";
import { ORIGENS, NIVEIS, calculateCommissionPart, calculateCommissionValue, origemLabel, nivelLabel, type OrigemNegocio, type NivelCorretor } from "@/lib/comissaoHR";
import * as XLSX from "xlsx";
import { useReportsPeriod } from "@/hooks/useReportsPeriod";

type Venda = {
  id: string;
  data_venda: string;
  valor_venda: number | null;
  valor_comissao: number | null;
  corretor_vendedor_id: string | null;
  corretor_captador_id: string | null;
  corretor_parceiro_id: string | null;
  percent_vendedor: number | null;
  percent_captador: number | null;
  percent_hr: number | null;
  status_pagamento: string | null;
  cliente_nome: string | null;
  origem_negocio: string | null;
  nivel_corretor: string | null;
};

import { formatBRL } from "@/lib/format";
const fmtBRL = (n: number) => formatBRL(n || 0, { dash: false });

const getVendaComissaoTotal = (v: Venda) =>
  calculateCommissionValue(v.valor_venda || 0, {
    vendedor: v.percent_vendedor ?? 0,
    captador: v.percent_captador ?? 0,
    hr: v.percent_hr ?? 0,
  });


export default function FaturamentoReport() {
  const { inicio, fim, label: periodoLabel, refreshKey } = useReportsPeriod();
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [profiles, setProfiles] = useState<{ id: string; nome: string }[]>([]);
  const [corretores, setCorretores] = useState<{ id: string; nome: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [papel, setPapel] = useState<"todos" | "vendedor" | "captador" | "hr">("todos");
  const [corretorId, setCorretorId] = useState<string>("none");
  const [origem, setOrigem] = useState<"todos" | OrigemNegocio>("todos");
  const [nivel, setNivel] = useState<"todos" | NivelCorretor>("todos");

  const [vendaAberta, setVendaAberta] = useState<Venda | null>(null);
  const [comPagas, setComPagas] = useState<Record<string, { pago: number; total: number }>>({});

  const load = async () => {
    setLoading(true);
    const [{ data: v }, { data: p }, { data: rs }] = await Promise.all([
      supabase.from("vendas").select("*").order("data_venda", { ascending: false }),
      consultarPerfisRelatorios(),
      supabase.from("user_roles").select("user_id, role").eq("role", "corretor"),
    ]);
    setVendas((v ?? []) as any);
    const { data: parc } = await supabase.from("venda_parcelas").select("venda_id,valor,status").eq("fluxo", "comissao");
    const agg: Record<string, { pago: number; total: number }> = {};
    (parc ?? []).forEach((x: any) => {
      const a = (agg[x.venda_id] ??= { pago: 0, total: 0 });
      a.total += Number(x.valor) || 0;
      if (x.status === "paga") a.pago += Number(x.valor) || 0;
    });
    setComPagas(agg);
    const todos = (p ?? []).map((x: any) => ({ id: x.user_id, nome: x.nome || "Sem nome" }));
    setProfiles(todos);
    const idsCorretores = new Set((rs ?? []).map((r: any) => r.user_id));
    setCorretores(todos.filter((x) => idsCorretores.has(x.id)));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const nameOf = useMemo(() => {
    const m = new Map(profiles.map((p) => [p.id, p.nome]));
    return (id?: string | null) => (id ? m.get(id) || "—" : "—");
  }, [profiles]);

  const range = useMemo(
    () => ({ from: new Date(inicio + "T00:00:00"), to: new Date(fim + "T23:59:59") }),
    [inicio, fim],
  );

  const filtered = useMemo(() => {
    return vendas.filter((v) => {
      if (!v.data_venda) return false;
      const dia = String(v.data_venda).length <= 10 ? String(v.data_venda) : dayKeyCRM(v.data_venda);
      if (dia < inicio || dia > fim) return false;
      if (origem !== "todos" && v.origem_negocio !== origem) return false;
      if (nivel !== "todos" && v.nivel_corretor !== nivel) return false;
      if (corretorId !== "none") {
        const inRole =
          (papel === "todos" || papel === "vendedor") && v.corretor_vendedor_id === corretorId ||
          (papel === "todos" || papel === "captador") && v.corretor_captador_id === corretorId;
        if (!inRole) return false;
      }
      return true;
    });
  }, [vendas, inicio, fim, papel, corretorId, origem, nivel]);

  // KPIs
  const kpis = useMemo(() => {
    let vgv = 0, comissao = 0, hr = 0, corretores = 0;
    filtered.forEach((v) => {
      const val = v.valor_venda || 0;
      vgv += val;
      comissao += getVendaComissaoTotal(v);
      hr += calculateCommissionPart(val, v.percent_hr ?? 0);
      corretores += calculateCommissionPart(val, (v.percent_vendedor ?? 0) + (v.percent_captador ?? 0));
    });
    return { vgv, comissao, hr, corretores, count: filtered.length, hrPct: vgv > 0 ? (hr / vgv) * 100 : 0 };
  }, [filtered]);

  // Ranking
  type Row = {
    corretor_id: string;
    nome: string;
    vgv_vendedor: number; vgv_captador: number;
    com_vendedor: number; com_captador: number;
    vendas_vendedor: number; vendas_captador: number;
    vgv_unico: number;
  };
  const ranking = useMemo(() => {
    const map = new Map<string, Row>();
    const ensure = (id: string): Row => {
      let r = map.get(id);
      if (!r) {
        r = { corretor_id: id, nome: nameOf(id), vgv_vendedor: 0, vgv_captador: 0, com_vendedor: 0, com_captador: 0, vendas_vendedor: 0, vendas_captador: 0, vgv_unico: 0 };
        map.set(id, r);
      }
      return r;
    };
    filtered.forEach((v) => {
      const val = v.valor_venda || 0;
      const creditados = new Set<string>();
      if (v.corretor_vendedor_id && (papel === "todos" || papel === "vendedor")) creditados.add(v.corretor_vendedor_id);
      if (v.corretor_captador_id && (papel === "todos" || papel === "captador")) creditados.add(v.corretor_captador_id);
      creditados.forEach((id) => { ensure(id).vgv_unico += val; });
      if (v.corretor_vendedor_id && (papel === "todos" || papel === "vendedor")) {
        const r = ensure(v.corretor_vendedor_id);
        r.vgv_vendedor += val;
        r.com_vendedor += calculateCommissionPart(val, v.percent_vendedor ?? 0);
        r.vendas_vendedor++;
      }
      if (v.corretor_captador_id && (papel === "todos" || papel === "captador")) {
        const r = ensure(v.corretor_captador_id);
        r.vgv_captador += val;
        r.com_captador += calculateCommissionPart(val, v.percent_captador ?? 0);
        r.vendas_captador++;
      }
    });
    return [...map.values()].sort((a, b) =>
      b.vgv_unico - a.vgv_unico
    );
  }, [filtered, papel, nameOf]);

  // Evolução mensal
  const [chartMode, setChartMode] = useState<"vgv" | "comissao">("vgv");
  const chartData = useMemo(() => {
    const buckets = new Map<string, { mes: string; Vendedor: number; Captador: number; HR: number }>();
    filtered.forEach((v) => {
      const d = new Date(v.data_venda);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      let b = buckets.get(key);
      if (!b) { b = { mes: key, Vendedor: 0, Captador: 0, HR: 0 }; buckets.set(key, b); }
      const val = v.valor_venda || 0;
      if (chartMode === "vgv") {
        if (v.corretor_vendedor_id) b.Vendedor += val;
        if (v.corretor_captador_id) b.Captador += val;
        b.HR += val; // a casa participa de toda venda
      } else {
        b.Vendedor += calculateCommissionPart(val, v.percent_vendedor ?? 0);
        b.Captador += calculateCommissionPart(val, v.percent_captador ?? 0);
        b.HR += calculateCommissionPart(val, v.percent_hr ?? 0);
      }
    });
    return [...buckets.values()].sort((a, b) => a.mes.localeCompare(b.mes));
  }, [filtered, chartMode]);

  const exportRanking = () => {
    const rows = ranking.map((r) => ({
      Corretor: r.nome,
      "VGV Vendedor": r.vgv_vendedor,
      "VGV Captador": r.vgv_captador,
      "VGV Total": r.vgv_unico,
      "Comissão Vendedor": r.com_vendedor,
      "Comissão Captador": r.com_captador,
      "Comissão do corretor": r.com_vendedor + r.com_captador,
      "Nº Vendas (Vendedor)": r.vendas_vendedor,
      "Nº Vendas (Captador)": r.vendas_captador,
    }));
    rows.push({ Corretor: "Total corretores", "Comissão do corretor": kpis.corretores } as any);
    rows.push({ Corretor: `HR Imóveis (casa) · ${kpis.hrPct.toFixed(2).replace(".", ",")}% médio`, "VGV Total": kpis.vgv, "Comissão do corretor": kpis.hr, "Nº Vendas (Captador)": kpis.count } as any);
    rows.push({ Corretor: "Total geral (corretores + HR)", "Comissão do corretor": kpis.corretores + kpis.hr } as any);
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Faturamento");
    XLSX.writeFile(wb, `faturamento-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const showVendedor = papel === "todos" || papel === "vendedor";
  const showCaptador = papel === "todos" || papel === "captador";

  return (
    <Card className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg md:text-xl font-semibold flex items-center gap-2"><Coins className="h-5 w-5 text-primary shrink-0" /> Faturamento</h2>
          <p className="text-sm text-muted-foreground">VGV e comissão por corretor responsável.</p>
        </div>
        <Button size="sm" variant="outline" onClick={exportRanking} disabled={loading} className="w-full sm:w-auto">
          <Download className="h-4 w-4 mr-2" /> Exportar ranking
        </Button>
      </div>


      {/* Filtros */}
      <div className="text-sm text-muted-foreground">Período: <span className="font-medium text-foreground">{periodoLabel}</span></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">

        <div>
          <Label className="text-xs">Papel</Label>
          <Select value={papel} onValueChange={(v) => setPapel(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="vendedor">Vendedor</SelectItem>
              <SelectItem value="captador">Captador</SelectItem>
              <SelectItem value="hr">HR Imóveis</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Origem</Label>
          <Select value={origem} onValueChange={(v) => setOrigem(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas</SelectItem>
              {ORIGENS.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Nível</Label>
          <Select value={nivel} onValueChange={(v) => setNivel(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              {NIVEIS.map((n) => <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Corretor</Label>
          <SearchableSelect
            value={corretorId}
            onChange={setCorretorId}
            options={corretores}
            placeholder="Todos…"
            emptyLabel="Todos"
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="p-3 sm:p-4 min-w-0">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="h-3 w-3 shrink-0" /> VGV total</div>
          <div className="text-base sm:text-xl md:text-2xl font-semibold mt-1 break-words">{fmtBRL(kpis.vgv)}</div>
        </Card>
        <Card className="p-3 sm:p-4 min-w-0">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><Coins className="h-3 w-3 shrink-0" /> Comissão dos corretores</div>
          <div className="text-base sm:text-xl md:text-2xl font-semibold mt-1 break-words">{fmtBRL(kpis.corretores)}</div>
          <div className="text-[11px] text-muted-foreground">vendedor + captador</div>
        </Card>
        <Card className="p-3 sm:p-4 min-w-0">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><Building2 className="h-3 w-3 shrink-0" /> Comissão HR Imóveis</div>
          <div className="text-base sm:text-xl md:text-2xl font-semibold mt-1 break-words">{fmtBRL(kpis.hr)}</div>
          <div className="text-[11px] text-muted-foreground">{kpis.hrPct.toFixed(2).replace(".", ",")}% médio do VGV</div>
        </Card>
        <Card className="p-3 sm:p-4 min-w-0">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><Coins className="h-3 w-3 shrink-0" /> Comissão total</div>
          <div className="text-base sm:text-xl md:text-2xl font-semibold mt-1 break-words">{fmtBRL(kpis.comissao)}</div>
          <div className="text-[11px] text-muted-foreground">corretores + HR</div>
        </Card>
        <Card className="p-3 sm:p-4 min-w-0">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><BarChart3 className="h-3 w-3 shrink-0" /> Nº de vendas</div>
          <div className="text-base sm:text-xl md:text-2xl font-semibold mt-1">{kpis.count}</div>
        </Card>
      </div>

      {/* Gráfico */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="font-semibold text-sm">Evolução mensal</h3>
          <Tabs value={chartMode} onValueChange={(v) => setChartMode(v as any)}>
            <TabsList className="h-8">
              <TabsTrigger value="vgv" className="text-xs">VGV</TabsTrigger>
              <TabsTrigger value="comissao" className="text-xs">Comissão</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="h-64 sm:h-72 -mx-2 sm:mx-0">
          {chartData.length === 0 ? (
            <div className="h-full grid place-items-center text-muted-foreground text-sm">Sem dados no período.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={48} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))} />
                <Tooltip formatter={(v: any) => fmtBRL(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Vendedor" fill="hsl(var(--primary))" />
                <Bar dataKey="Captador" fill="hsl(var(--accent))" />
                <Bar dataKey="HR" fill="hsl(var(--muted-foreground))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* Vendas do período */}
      <Card className="p-3 sm:p-4 overflow-x-auto">
        <h3 className="font-semibold text-sm mb-3">Vendas do período</h3>
        {loading ? (
          <p className="text-muted-foreground text-sm">Carregando…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground text-sm">Sem vendas no período.</p>
        ) : (
          <Table className="[&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Captador</TableHead>
                <TableHead className="text-right">Valor da venda</TableHead>
                <TableHead className="text-right">Comissão corretores</TableHead>
                <TableHead className="text-right">Comissão HR (%)</TableHead>
                <TableHead className="text-right">Comissão total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...filtered]
                .sort((a, b) => String(b.data_venda).localeCompare(String(a.data_venda)))
                .map((v) => {
                  const dia = String(v.data_venda).length <= 10 ? String(v.data_venda) : dayKeyCRM(v.data_venda);
                  const [y, m, d] = dia.split("-");
                  return (
                    <TableRow
                      key={v.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setVendaAberta(v)}
                    >
                      <TableCell>{d}/{m}/{y}</TableCell>
                      <TableCell className="font-medium">{v.cliente_nome || "—"}</TableCell>
                      <TableCell>{nameOf(v.corretor_vendedor_id)}</TableCell>
                      <TableCell>{nameOf(v.corretor_captador_id)}</TableCell>
                      <TableCell className="text-right">{fmtBRL(v.valor_venda || 0)}</TableCell>
                      <TableCell className="text-right">{fmtBRL(calculateCommissionPart(v.valor_venda || 0, (v.percent_vendedor ?? 0) + (v.percent_captador ?? 0)))}</TableCell>
                      <TableCell className="text-right">{fmtBRL(calculateCommissionPart(v.valor_venda || 0, v.percent_hr ?? 0))} · {String(v.percent_hr ?? 0).replace(".", ",")}%</TableCell>
                      <TableCell className="text-right">{fmtBRL(getVendaComissaoTotal(v))}</TableCell>
                      <TableCell>
                        <div>{v.status_pagamento || "—"}</div>
                        {comPagas[v.id] && (
                          <div className="text-[10px] text-muted-foreground">
                            Comissão recebida {comPagas[v.id]!.pago.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} · falta {Math.max(0, comPagas[v.id]!.total - comPagas[v.id]!.pago).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              <TableRow className="bg-muted/30">
                <TableCell className="font-semibold" colSpan={4}>
                  Total — {filtered.length} {filtered.length === 1 ? "venda" : "vendas"}
                </TableCell>
                <TableCell className="text-right font-semibold">{fmtBRL(kpis.vgv)}</TableCell>
                <TableCell className="text-right font-semibold">{fmtBRL(kpis.corretores)}</TableCell>
                <TableCell className="text-right font-semibold">{fmtBRL(kpis.hr)}</TableCell>
                <TableCell className="text-right font-semibold">{fmtBRL(kpis.comissao)}</TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Ranking */}
      <Card className="p-3 sm:p-4 overflow-x-auto">
        <h3 className="font-semibold text-sm mb-3">Ranking por corretor</h3>
        {loading ? (
          <p className="text-muted-foreground text-sm">Carregando…</p>
        ) : ranking.length === 0 ? (
          <p className="text-muted-foreground text-sm">Sem vendas no período.</p>
        ) : (
          <Table className="[&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
            <TableHeader>
              <TableRow>
                <TableHead>Corretor</TableHead>
                {showVendedor && <TableHead className="text-right">VGV vendedor</TableHead>}
                {showCaptador && <TableHead className="text-right">VGV captador</TableHead>}
                <TableHead className="text-right">VGV total</TableHead>
                {showVendedor && <TableHead className="text-right">Comissão vendedor</TableHead>}
                {showCaptador && <TableHead className="text-right">Comissão captador</TableHead>}
                <TableHead className="text-right">Comissão do corretor</TableHead>
                <TableHead className="text-right">Nº vendas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranking.map((r) => (
                <TableRow key={r.corretor_id}>
                  <TableCell className="font-medium">{r.nome}</TableCell>
                  {showVendedor && <TableCell className="text-right">{fmtBRL(r.vgv_vendedor)}</TableCell>}
                  {showCaptador && <TableCell className="text-right">{fmtBRL(r.vgv_captador)}</TableCell>}
                  <TableCell className="text-right font-semibold">{fmtBRL(r.vgv_unico)}</TableCell>
                  {showVendedor && <TableCell className="text-right">{fmtBRL(r.com_vendedor)}</TableCell>}
                  {showCaptador && <TableCell className="text-right">{fmtBRL(r.com_captador)}</TableCell>}
                  <TableCell className="text-right font-semibold">{fmtBRL(r.com_vendedor + r.com_captador)}</TableCell>
                  <TableCell className="text-right">{Math.max(r.vendas_vendedor, r.vendas_captador)}</TableCell>
                </TableRow>
              ))}
              {papel !== "hr" && (
                <TableRow className="bg-muted/20">
                  <TableCell className="font-semibold">Total corretores</TableCell>
                  {showVendedor && <TableCell />}
                  {showCaptador && <TableCell />}
                  <TableCell />
                  {showVendedor && <TableCell className="text-right">{fmtBRL(ranking.reduce((s, r) => s + r.com_vendedor, 0))}</TableCell>}
                  {showCaptador && <TableCell className="text-right">{fmtBRL(ranking.reduce((s, r) => s + r.com_captador, 0))}</TableCell>}
                  <TableCell className="text-right font-semibold">{fmtBRL(ranking.reduce((s, r) => s + r.com_vendedor + r.com_captador, 0))}</TableCell>
                  <TableCell />
                </TableRow>
              )}
              {(papel === "todos" || papel === "hr") && (
                <TableRow className="bg-muted/30">
                  <TableCell className="font-semibold">HR Imóveis (casa) <span className="text-xs font-normal text-muted-foreground">· {kpis.hrPct.toFixed(2).replace(".", ",")}% médio</span></TableCell>
                  {showVendedor && <TableCell className="text-right">—</TableCell>}
                  {showCaptador && <TableCell className="text-right">—</TableCell>}
                  <TableCell className="text-right font-semibold">{fmtBRL(kpis.vgv)}</TableCell>
                  {showVendedor && <TableCell className="text-right">—</TableCell>}
                  {showCaptador && <TableCell className="text-right">—</TableCell>}
                  <TableCell className="text-right font-semibold">{fmtBRL(kpis.hr)}</TableCell>
                  <TableCell className="text-right">{kpis.count}</TableCell>
                </TableRow>
              )}
              {papel === "todos" && (
                <TableRow className="bg-muted/50">
                  <TableCell className="font-semibold">Total geral (corretores + HR)</TableCell>
                  {showVendedor && <TableCell />}
                  {showCaptador && <TableCell />}
                  <TableCell />
                  {showVendedor && <TableCell />}
                  {showCaptador && <TableCell />}
                  <TableCell className="text-right font-semibold">{fmtBRL(kpis.corretores + kpis.hr)}</TableCell>
                  <TableCell />
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <NovaVendaDialog
        open={!!vendaAberta}
        onOpenChange={(o) => { if (!o) setVendaAberta(null); }}
        initial={vendaAberta}
        onSaved={() => { setVendaAberta(null); load(); }}
      />
    </Card>
  );
}
