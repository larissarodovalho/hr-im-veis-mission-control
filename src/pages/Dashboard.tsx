import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/hooks/useRole";
import { useAlertasCorretor, useRankingCorretores, selosDoRanking } from "@/hooks/useCarteira";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STAGES, ETAPAS_ATIVAS_FUNIL, leadOcultoPorConta, daysSince, slaColor, slaLabel, SOURCES } from "@/lib/leads";
import { dayKeyCRM, todayCRM } from "@/lib/datetime";
import { Link, useNavigate } from "@/lib/router-compat";
import { TrendingUp, Users, Clock, Calendar, AlertTriangle, Phone, MapPin, Globe, UserPlus, UserCheck, Activity, CheckCircle2, XCircle, Briefcase } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Cell, LineChart, Line,
} from "recharts";

const CHART_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--danger))", "hsl(var(--muted-foreground))"];


function CarteiraResumoCard() {
  const { dados } = useAlertasCorretor(null);
  if (!dados || dados.total_ativas === 0) return null;
  return (
    <Card className="p-4 md:p-6">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-semibold">Carteira HR Imóveis</h2>
        </div>
        <Link to="/crm/minha-carteira" className="text-sm text-primary hover:underline">Abrir carteira</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { l: "Contas ativas", v: dados.total_ativas, tom: "" },
          { l: "Atrasadas", v: dados.atrasadas, tom: dados.atrasadas > 0 ? "text-destructive" : "" },
          { l: "Ações vencidas", v: dados.acao_vencida, tom: dados.acao_vencida > 0 ? "text-amber-600" : "" },
          { l: "Sem próxima ação", v: dados.sem_proxima_acao, tom: "" },
        ].map((k) => (
          <div key={k.l} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{k.l}</p>
            <p className={`text-2xl font-semibold ${k.tom}`}>{k.v}</p>
          </div>
        ))}
      </div>
      <CarteiraTop3 />
    </Card>
  );
}

function CarteiraTop3() {
  const { isAdmin, isGestor } = useRole();
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const pad = (n: number) => String(n).padStart(2, "0");
  const inicioISO = `${y}-${pad(m)}-01T00:00:00`;
  const fimISO = `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}T23:59:59`;
  const { rows, loading } = useRankingCorretores(inicioISO, fimISO);
  if (!isAdmin && !isGestor) return null;
  if (loading) return <p className="text-xs text-muted-foreground mt-3">Carregando top 3…</p>;
  if (rows.length === 0) return null;
  const top = rows.slice(0, 3);
  const medalha = ["🥇", "🥈", "🥉"];
  return (
    <div className="mt-3 pt-3 border-t">
      <p className="text-xs text-muted-foreground mb-2">Top 3 corretores do mês</p>
      <div className="space-y-1.5">
        {top.map((r, i) => (
          <div key={r.corretor_id} className="flex items-center gap-2 text-sm">
            <span className="w-5">{medalha[i]}</span>
            <span className="font-medium flex-1 truncate">{r.corretor_nome}</span>
            <span className="text-xs text-muted-foreground">{selosDoRanking(r)[0] ?? ""}</span>
            <span className="tabular-nums font-semibold">{r.score.toFixed(0)} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { roles } = useAuth();
  const canSeeSiteVisits = roles.includes("admin") || roles.includes("gestor");
  const [leads, setLeads] = useState<any[]>([]);
  const [reunioes, setReunioes] = useState<any[]>([]);
  const [visitas, setVisitas] = useState<any[]>([]);
  const [ligacoes, setLigacoes] = useState<any[]>([]);
  const [siteVisits, setSiteVisits] = useState<Array<{ dia: string; visitas: number; visitantes_unicos: number }>>([]);
  const [convertedIds, setConvertedIds] = useState<Set<string>>(new Set());
  const [futureTaskIds, setFutureTaskIds] = useState<Set<string>>(new Set());

  const monthStart = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(1); return d; }, []);
  const monthEnd = useMemo(() => { const d = new Date(monthStart); d.setMonth(d.getMonth() + 1); return d; }, [monthStart]);

  useEffect(() => {
    (async () => {
      const [l, r, v, c, iv, ic, contasRes, tarefasRes] = await Promise.all([
        supabase.from("leads").select("id,nome,etapa_funil,origem,ultima_interacao,created_at,reaberto_em,conta_id").order("created_at", { ascending: false }),
        supabase.from("reunioes").select("id,status,agendada_para,lead_id"),
        supabase.from("visitas").select("id,status,data_visita").gte("data_visita", monthStart.toISOString()).lt("data_visita", monthEnd.toISOString()),
        supabase.from("ligacoes").select("id,resultado,data").gte("data", monthStart.toISOString()).lt("data", monthEnd.toISOString()),
        supabase.from("interacoes").select("id,resultado,agendado_para,created_at").eq("tipo", "visita").gte("created_at", monthStart.toISOString()).lt("created_at", monthEnd.toISOString()),
        supabase.from("interacoes").select("id,resultado,agendado_para,created_at").eq("tipo", "ligacao").gte("created_at", monthStart.toISOString()).lt("created_at", monthEnd.toISOString()),
        // Mesmos dados da aba Leads: convertidos em conta e tarefas pendentes com prazo
        supabase.from("contas").select("lead_id_origem, desclassificada").not("lead_id_origem", "is", null),
        supabase.from("tarefas").select("lead_id, prazo").not("lead_id", "is", null).not("prazo", "is", null).neq("status", "Concluída").limit(1000),
      ]);
      const vMerged = [
        ...((v.data ?? []).map((x: any) => ({ id: `v-${x.id}`, status: x.status, data_visita: x.data_visita }))),
        ...((iv.data ?? []).map((x: any) => ({ id: `iv-${x.id}`, status: null, data_visita: x.agendado_para ?? x.created_at }))),
      ];
      const cMerged = [
        ...((c.data ?? []).map((x: any) => ({ id: `c-${x.id}`, resultado: x.resultado, data: x.data }))),
        ...((ic.data ?? []).map((x: any) => ({ id: `ic-${x.id}`, resultado: x.resultado, data: x.agendado_para ?? x.created_at }))),
      ];
      setLeads(l.data ?? []); setReunioes(r.data ?? []); setVisitas(vMerged); setLigacoes(cMerged);
      // Conta desclassificada devolve o lead ao funil (mesma regra do FunilLeadsReport)
      setConvertedIds(new Set(((contasRes.data ?? []) as any[]).filter((x) => x.lead_id_origem && !x.desclassificada).map((x) => x.lead_id_origem as string)));
      const nowTs = Date.now();
      setFutureTaskIds(new Set(
        ((tarefasRes.data ?? []) as any[])
          .filter((t) => t.lead_id && t.prazo && new Date(t.prazo).getTime() >= nowTs)
          .map((t) => t.lead_id as string)
      ));
    })();
  }, [monthStart, monthEnd]);

  useEffect(() => {
    if (!canSeeSiteVisits) return;
    (async () => {
      const { data } = await supabase.rpc("get_site_visits_daily" as any, { days: 30 });
      const rows = ((data as any[]) ?? []).map((r) => ({
        dia: r.dia,
        visitas: Number(r.visitas) || 0,
        visitantes_unicos: Number(r.visitantes_unicos) || 0,
      }));
      setSiteVisits(rows);
    })();
  }, [canSeeSiteVisits]);

  const siteVisitsChart = useMemo(
    () =>
      siteVisits.map((r) => ({
        ...r,
        label: `${r.dia.slice(8, 10)}/${r.dia.slice(5, 7)}`,
      })),
    [siteVisits],
  );
  const siteVisitsTotal = useMemo(() => siteVisits.reduce((a, r) => a + r.visitas, 0), [siteVisits]);
  const siteVisitsToday = useMemo(() => {
    const today = todayCRM();
    return siteVisits.find((r) => r.dia === today)?.visitas ?? 0;
  }, [siteVisits]);
  const siteUniqueTotal = useMemo(() => {
    // Soma diária aproxima visitantes únicos (não deduplica entre dias).
    return siteVisits.reduce((a, r) => a + r.visitantes_unicos, 0);
  }, [siteVisits]);

  // KPIs principais: todos os leads (sincronizado com a aba Leads)
  const leadIds = useMemo(() => new Set(leads.map(l => l.id)), [leads]);

  const total = leads.length;
  const reunioesMesList = useMemo(
    () => reunioes.filter(m => {
      const d = new Date(m.agendada_para);
      return d >= monthStart && d < monthEnd && m.lead_id && leadIds.has(m.lead_id);
    }),
    [reunioes, monthStart, monthEnd, leadIds]
  );
  const leadsComReuniao = new Set(
    reunioesMesList
      .filter((m: any) => ["agendada", "realizada", "confirmada"].includes((m.status || "agendada").toLowerCase()))
      .map((m: any) => m.lead_id)
      .filter(Boolean)
  ).size;
  const rate = total ? Math.round((leadsComReuniao / total) * 100) : 0;
  // Mesma regra da aba Leads ("Precisam nutrição"): fora convertidos em conta e leads com tarefa futura agendada
  const overdue = leads.filter(l => {
    if (leadOcultoPorConta(l, convertedIds)) return false;
    if (futureTaskIds.has(l.id)) return false;
    const d = daysSince(l.ultima_interacao ?? l.created_at);
    return d !== null && d > 3 && !["Fechado", "Perdido"].includes(l.etapa_funil);
  });
  const convertidosEmConta = leads.filter(l => leadOcultoPorConta(l, convertedIds)).length;
  const reunioesMes = reunioesMesList.length;
  const bySource = leads.reduce<Record<string, number>>((acc, l) => { const k = l.origem || "manual"; acc[k] = (acc[k] || 0) + 1; return acc; }, {});


  const leadsTrend = useMemo(() => {
    const days: any[] = [];
    const [y, m, dd] = todayCRM().split("-").map(Number);
    for (let i = 29; i >= 0; i--) {
      // meio-dia UTC = 08h em Cuiabá: mesmo dia garantido para gerar a chave
      const base = new Date(Date.UTC(y!, m! - 1, dd! - i, 12));
      const key = dayKeyCRM(base);
      days.push({ date: key, label: `${key.slice(8, 10)}/${key.slice(5, 7)}`, novos: 0 });
    }
    leads.forEach(l => { const k = dayKeyCRM(l.created_at); const day = days.find(d => d.date === k); if (day) day.novos += 1; });
    return days;
  }, [leads]);


  const reunioesByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    reunioesMesList.forEach(m => { const s = m.status || "agendada"; counts[s] = (counts[s] || 0) + 1; });
    return Object.entries(counts).map(([k, v]) => ({ name: k, value: v }));
  }, [reunioesMesList]);

  const callsByResult = useMemo(() => {
    const counts: Record<string, number> = {};
    ligacoes.forEach(c => { const k = c.resultado || "outro"; counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts).map(([k, v]) => ({ name: k, total: v }));
  }, [ligacoes]);

  const callsTotal = ligacoes.length;
  const visitsTotal = visitas.length;

  const visitsTrend = useMemo(() => {
    const buckets: any[] = [];
    let weekStart = new Date(monthStart);
    let idx = 1;
    while (weekStart < monthEnd) {
      const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
      const cap = weekEnd > monthEnd ? monthEnd : weekEnd;
      const total = visitas.filter(v => { const d = new Date(v.data_visita); return d >= weekStart && d < cap; }).length;
      buckets.push({ label: `Sem ${idx}`, total });
      weekStart = weekEnd;
      idx++;
    }
    return buckets;
  }, [visitas, monthStart, monthEnd]);

  return (
    <div className="p-4 md:p-8 pb-12 space-y-6">
      <header>
        <h1 className="font-display text-2xl md:text-3xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral de todos os leads</p>
      </header>


      {(() => {
        // Mesmas etapas ativas do funil da aba Leads / relatório (Novo Lead, Pré-atendimento, Em Contato, Conversa Ativa)
        // Leads convertidos em conta não entram nos KPIs de etapa — o kanban da aba Leads os esconde
        // (aparecem apenas no KPI "Convertidos em conta"), então o Dashboard segue a mesma regra.
        const ativos = leads.filter(l => !leadOcultoPorConta(l, convertedIds));
        const ATENDIMENTO_STAGES = new Set(ETAPAS_ATIVAS_FUNIL);
        const emAtendimento = ativos.filter(l => ATENDIMENTO_STAGES.has(l.etapa_funil)).length;
        const novosSemContato = ativos.filter(l => l.etapa_funil === "Novo Lead").length;
        const fechados = ativos.filter(l => l.etapa_funil === "Fechado").length;
        const perdidos = ativos.filter(l => l.etapa_funil === "Perdido").length;
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KPI icon={Users} label="Total de leads" value={total} hint={`${emAtendimento} no funil · ${convertidosEmConta} convertidos em conta`} />
            <KPI icon={Activity} label="Em atendimento" value={emAtendimento} variant="accent" hint={`${emAtendimento - overdue.length} em dia · ${overdue.length} sem contato há 3+ dias`} />
            <KPI icon={UserPlus} label="Novos sem contato" value={novosSemContato} variant={novosSemContato > 0 ? "warning" : "default"} />
            <KPI icon={Clock} label="Sem atendimento (3d+)" value={overdue.length} variant={overdue.length > 0 ? "danger" : "default"} hint={`dentro dos ${emAtendimento} em atendimento`} />
            <KPI icon={UserCheck} label="Convertidos em conta" value={convertidosEmConta} variant="success" to="/crm/contas" hint="saíram do funil de leads" />
            <KPI icon={TrendingUp} label="Taxa de conversão" value={`${rate}%`} />
            <KPI icon={Calendar} label="Reuniões este mês" value={reunioesMes} />
            <KPI icon={CheckCircle2} label="Fechados" value={fechados} variant="success" />
            <KPI icon={XCircle} label="Perdidos" value={perdidos} variant="danger" />
          </div>
        );
      })()}

      <CarteiraResumoCard />

      {overdue.length > 0 && (
        <Card className="p-4 md:p-6 border-danger/30 bg-danger/5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5 text-danger" />
            <h2 className="font-display text-xl font-semibold">Leads atrasados</h2>
            <Badge variant="destructive">{overdue.length}</Badge>
          </div>
          <div className="space-y-2">
            {overdue.slice(0, 8).map(l => {
              const d = daysSince(l.ultima_interacao ?? l.created_at);
              return (
                <Link key={l.id} to={`/crm/leads/${l.id}`} className="flex items-center justify-between rounded-lg bg-card p-3 hover:shadow-soft transition">
                  <div>
                    <div className="font-medium">{l.nome}</div>
                    <div className="text-xs text-muted-foreground">{SOURCES[l.origem]?.label || l.origem}</div>
                  </div>
                  <Badge className={slaColor(d) + " border"}>{slaLabel(d)}</Badge>
                </Link>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold">Leads — últimos 30 dias</h2>
            <p className="text-sm text-muted-foreground">Novos leads recebidos por dia</p>
          </div>
          <Badge variant="secondary"><Users className="h-3 w-3 mr-1" /> {total} totais</Badge>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={leadsTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="gLeads" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.45} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={11} interval={3} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
            <Area type="monotone" dataKey="novos" name="Novos leads" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#gLeads)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {canSeeSiteVisits && (
        <Card className="p-4 md:p-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold flex items-center gap-2">
                <Globe className="h-5 w-5 text-accent" /> Acessos ao site — últimos 30 dias
              </h2>
              <p className="text-sm text-muted-foreground">Pageviews registrados em hrimoveis.com</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Badge variant="secondary">Hoje: {siteVisitsToday}</Badge>
              <Badge variant="secondary">30d: {siteVisitsTotal}</Badge>
              <Badge variant="outline">Visitantes únicos (soma): {siteUniqueTotal}</Badge>
            </div>
          </div>
          {siteVisitsTotal === 0 ? (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Ainda sem acessos registrados. Os dados aparecem aqui assim que visitantes navegarem no site.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={siteVisitsChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gSiteVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={11} interval={3} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(value: any, name: any) => [value, name === "visitas" ? "Acessos" : "Visitantes únicos"]}
                />
                <Area type="monotone" dataKey="visitas" name="visitas" stroke="hsl(var(--accent))" strokeWidth={2} fill="url(#gSiteVisits)" />

              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
      )}



      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          role="button"
          tabIndex={0}
          onClick={() => navigate("/crm/reunioes")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("/crm/reunioes"); } }}
          className="p-4 md:p-6 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2"><Calendar className="h-4 w-4 text-accent" /> Reuniões (mês)</h2>
            <Badge variant="secondary">{reunioesMes}</Badge>
          </div>
          {reunioesMes === 0 ? <p className="text-sm text-muted-foreground py-12 text-center">Sem reuniões.</p> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={reunioesByStatus} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" radius={[6,6,0,0]}>
                  {reunioesByStatus.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => navigate("/crm/ligacoes")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("/crm/ligacoes"); } }}
          className="p-4 md:p-6 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /> Ligações (mês)</h2>
            <Badge variant="secondary">{callsTotal}</Badge>
          </div>
          {callsTotal === 0 ? <p className="text-sm text-muted-foreground py-12 text-center">Sem ligações.</p> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={callsByResult} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => navigate("/crm/visitas")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("/crm/visitas"); } }}
          className="p-4 md:p-6 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2"><MapPin className="h-4 w-4 text-accent" /> Visitas (mês)</h2>
            <Badge variant="secondary">{visitsTotal}</Badge>
          </div>
          {visitsTotal === 0 ? <p className="text-sm text-muted-foreground py-12 text-center">Sem visitas.</p> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={visitsTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="total" fill="hsl(var(--accent))" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 md:p-6">
          <h2 className="font-display text-xl font-semibold mb-4">Leads por etapa</h2>
          <div className="space-y-2">
            {STAGES.map(s => {
              const count = leads.filter(l => l.etapa_funil === s.id).length;
              const pct = total ? (count / total) * 100 : 0;
              return (
                <div key={s.id}>
                  <div className="flex justify-between text-sm mb-1"><span>{s.label}</span><span className="text-muted-foreground">{count}</span></div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden"><div className={s.color + " h-full transition-all"} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="font-display text-xl font-semibold mb-4">Origem dos leads</h2>
          <div className="space-y-3">
            {Object.entries(bySource).sort((a,b) => b[1]-a[1]).map(([src, count]) => (
              <div key={src} className="flex items-center justify-between">
                <div className="flex items-center gap-2"><span>{SOURCES[src]?.emoji}</span><span>{SOURCES[src]?.label || src}</span></div>
                <Badge variant="secondary">{count}</Badge>
              </div>
            ))}
            {Object.keys(bySource).length === 0 && <p className="text-sm text-muted-foreground">Sem leads ainda.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

type KPIVariant = "default" | "accent" | "success" | "warning" | "danger";
const KPI_STYLES: Record<KPIVariant, { card: string; icon: string }> = {
  default: { card: "", icon: "bg-primary/10 text-primary" },
  accent: { card: "border-accent/30", icon: "bg-accent/10 text-accent" },
  success: { card: "border-success/30", icon: "bg-success/10 text-success" },
  warning: { card: "border-warning/30", icon: "bg-warning/10 text-warning" },
  danger: { card: "border-danger/30", icon: "bg-danger/10 text-danger" },
};

function KPI({ icon: Icon, label, value, hint, variant = "default", to }: { icon: any; label: string; value: any; hint?: string; variant?: KPIVariant; to?: string }) {
  const s = KPI_STYLES[variant];
  const card = (
    <Card className={"p-5 " + s.card + (to ? " hover:shadow-soft transition cursor-pointer" : "")}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="text-3xl font-display font-semibold mt-1">{value}</div>
          {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
        </div>
        <div className={"flex h-10 w-10 items-center justify-center rounded-lg " + s.icon}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
  return to ? <Link to={to}>{card}</Link> : card;
}
