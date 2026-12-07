import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { CalendarClock, Calendar, Phone, MapPin, ExternalLink, Camera, Pencil, Save, Trash2, Home } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { useRole } from "@/hooks/useRole";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useImoveisOpcoes, rotuloImovel } from "@/hooks/useImoveisOpcoes";
import { contarVisitas, STATUS_VISITA } from "@/lib/visitasRelatorio";
import { imagemOtimizada } from "@/lib/imagemOtimizada";
import { formatBRL } from "@/lib/format";
import { toCuiabaInputValue, fromCuiabaInputValue } from "@/lib/datetime";

type Item = {
  id: string;
  kind: "reuniao" | "ligacao" | "visita" | "captacao";
  when: string;
  status?: string | null;
  subtitle?: string | null;
  notes?: string | null;
  imovelId?: string | null;
};

const META = {
  reuniao: { label: "Reunião", icon: Calendar, color: "bg-violet-500/15 text-violet-700 border-violet-500/30", path: "/crm/reunioes" },
  ligacao: { label: "Ligação", icon: Phone, color: "bg-blue-500/15 text-blue-700 border-blue-500/30", path: "/crm/ligacoes" },
  visita: { label: "Visita", icon: MapPin, color: "bg-teal-500/15 text-teal-700 border-teal-500/30", path: "/crm/visitas" },
  captacao: { label: "Captação", icon: Camera, color: "bg-amber-500/15 text-amber-700 border-amber-500/30", path: "/crm/imoveis" },
} as const;

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function ContaAgendamentosList({ contaId, refreshKey = 0 }: { contaId: string; refreshKey?: number }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<{ when: string; notas: string; estagio: string; imovelId: string }>({ when: "", notas: "", estagio: "agendada", imovelId: "none" });
  const [dadosImoveis, setDadosImoveis] = useState<Record<string, { rotulo: string; valor: number | null; foto: string | null }>>({});
  const imoveis = useImoveisOpcoes(editing?.kind === "visita");
  const [saving, setSaving] = useState(false);
  const { isAdmin, isGestor } = useRole();
  const podeExcluirVisita = isAdmin || isGestor;

  const load = async () => {
    const [{ data: reunioes }, { data: ligacoes }, { data: visitas }, { data: captacoes }] = await Promise.all([
      supabase.from("reunioes").select("id, agendada_para, duracao_min, tipo, local, link, status, notas").eq("conta_id", contaId),
      supabase.from("ligacoes").select("id, data, duracao_seg, resultado, notas").eq("conta_id", contaId),
      supabase.from("visitas").select("id, data_visita, status, observacoes, imovel_id").eq("conta_id", contaId),
      supabase.from("captacoes_imovel").select("id, data_agendada, estagio, observacoes").eq("conta_id", contaId).not("data_agendada", "is", null),
    ]);

    const all: Item[] = [
      ...((reunioes as any[]) ?? []).map((r) => ({
        id: r.id,
        kind: "reuniao" as const,
        when: r.agendada_para,
        status: r.status,
        subtitle: [r.tipo, r.duracao_min ? `${r.duracao_min} min` : null, r.local, r.link].filter(Boolean).join(" • ") || null,
        notes: r.notas,
      })),
      ...((ligacoes as any[]) ?? []).map((l) => ({
        id: l.id,
        kind: "ligacao" as const,
        when: l.data,
        status: l.resultado,
        subtitle: l.duracao_seg ? `${Math.round(l.duracao_seg / 60)} min` : null,
        notes: l.notas,
      })),
      ...((visitas as any[]) ?? []).map((v) => ({
        id: v.id,
        kind: "visita" as const,
        when: v.data_visita,
        status: v.status,
        subtitle: null,
        notes: v.observacoes,
        imovelId: v.imovel_id,
      })),
      ...((captacoes as any[]) ?? []).map((c) => ({
        id: c.id,
        kind: "captacao" as const,
        when: c.data_agendada,
        status: c.estagio,
        subtitle: null,
        notes: c.observacoes,
      })),
    ].sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime());

    const imovelIds = [...new Set(((visitas as any[]) ?? []).map((v) => v.imovel_id).filter(Boolean))];
    if (imovelIds.length) {
      const { data: ims } = await supabase.from("imoveis").select("id, codigo, titulo, valor, fotos").in("id", imovelIds);
      setDadosImoveis(Object.fromEntries((ims ?? []).map((i) => [i.id, { rotulo: rotuloImovel(i), valor: i.valor ?? null, foto: i.fotos?.[0] ?? null }])));
    }

    setItems(all);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel(`conta-agenda-${contaId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reunioes", filter: `conta_id=eq.${contaId}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "ligacoes", filter: `conta_id=eq.${contaId}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "visitas", filter: `conta_id=eq.${contaId}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "captacoes_imovel", filter: `conta_id=eq.${contaId}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contaId, refreshKey]);

  const openEdit = (it: Item) => {
    setEditing(it);
    setForm({
      when: it.kind === "visita" ? toCuiabaInputValue(it.when) : toLocalInput(it.when),
      notas: it.notes ?? "",
      estagio: (it.status as string) ?? (it.kind === "visita" ? "Agendada" : "agendada"),
      imovelId: it.imovelId ?? "none",
    });
  };

  const closeEdit = () => { setEditing(null); };

  const excluirVisita = async (it: Item) => {
    if (!window.confirm("Excluir esta visita? Ela sai do histórico do cliente, da agenda e dos relatórios. Esta ação não pode ser desfeita.")) return;
    const { data, error } = await supabase.from("visitas").delete().eq("id", it.id).select("id");
    if (error) { toast.error(error.message); return; }
    if (!data?.length) { toast.error("Você não tem permissão para excluir esta visita."); return; }
    toast.success("Visita excluída");
    supabase.functions.invoke("gcal-push", {
      body: { entity_type: "visita", entity_id: it.id, action: "delete" },
    }).catch(() => {});
    load();
  };

  const saveEdit = async () => {
    if (!editing) return;
    if (!form.when) { toast.error("Informe data e hora"); return; }
    if (editing.kind === "visita") {
      const quando = fromCuiabaInputValue(form.when);
      if (!quando) { toast.error("Informe data e hora"); return; }
      setSaving(true);
      const { error } = await supabase
        .from("visitas")
        .update({
          data_visita: quando,
          observacoes: form.notas?.trim() || null,
          status: form.estagio,
          imovel_id: form.imovelId === "none" ? null : form.imovelId,
        })
        .eq("id", editing.id);
      setSaving(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Visita atualizada");
      supabase.functions.invoke("gcal-push", {
        body: { entity_type: "visita", entity_id: editing.id, action: "update" },
      }).catch(() => {});
      closeEdit();
      load();
      return;
    }
    setSaving(true);
    const whenISO = new Date(form.when).toISOString();
    const { error } = await supabase
      .from("captacoes_imovel")
      .update({
        data_agendada: whenISO,
        observacoes: form.notas?.trim() || null,
        estagio: form.estagio,
      })
      .eq("id", editing.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Captação atualizada");
    supabase.functions.invoke("gcal-push", {
      body: { entity_type: "captacao", entity_id: editing.id, action: "update" },
    }).catch(() => {});
    closeEdit();
  };

  const visitas = contarVisitas(items.filter((i) => i.kind === "visita").map((i) => ({ imovel_id: i.imovelId ?? null, status: i.status ?? null })));
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-semibold flex items-center gap-2">
        <CalendarClock className="h-5 w-5" /> Agendamentos
      </h3>

      {visitas.visitas > 0 && (
        <div className="flex flex-wrap gap-2 text-sm" data-testid="resumo-visitas">
          <Badge variant="outline" className="bg-teal-500/15 text-teal-700 border-teal-500/30 font-normal">
            <MapPin className="h-3.5 w-3.5 mr-1" /> {plural(visitas.imoveisVisitados.length, "imóvel visitado", "imóveis visitados")}
          </Badge>
          <Badge variant="outline" className="font-normal">{plural(visitas.imoveisMarcados.length, "imóvel com visita marcada", "imóveis com visita marcada")}</Badge>
          <Badge variant="outline" className="font-normal">{plural(visitas.visitas, "visita", "visitas")} · {plural(visitas.realizadas, "realizada", "realizadas")}</Badge>
          {visitas.semImovel > 0 && (
            <Badge variant="outline" className="bg-amber-500/15 text-amber-700 border-amber-500/30 font-normal">
              {plural(visitas.semImovel, "visita sem imóvel informado", "visitas sem imóvel informado")}
            </Badge>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">Nenhum agendamento ainda. Use os botões acima para criar.</p>
      ) : (
        <ol className="relative border-l border-border ml-3 space-y-4">
          {items.map((it) => {
            const meta = META[it.kind];
            const Icon = meta.icon;
            const isFuture = new Date(it.when).getTime() > Date.now();
            return (
              <li key={`${it.kind}-${it.id}`} className="ml-4">
                <span className={`absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full border ${meta.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className={meta.color}>{meta.label}</Badge>
                    <span className="text-sm font-medium">
                      {format(new Date(it.when), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                    {isFuture && <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 border-emerald-500/30">Futuro</Badge>}
                    {it.status && <Badge variant="secondary">{it.status}</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    {(it.kind === "captacao" || it.kind === "visita") && (
                      <Button size="sm" variant="ghost" onClick={() => openEdit(it)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Editar
                      </Button>
                    )}
                    {it.kind === "visita" && podeExcluirVisita && (
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => excluirVisita(it)}>
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Excluir
                      </Button>
                    )}
                    <Button asChild size="sm" variant="ghost">
                      <Link to={meta.path}><ExternalLink className="h-3.5 w-3.5 mr-1" /> Abrir</Link>
                    </Button>
                  </div>
                </div>
                {it.kind === "visita" && (
                  it.imovelId ? (
                    <div className="flex items-center gap-3 mt-2" data-testid="visita-imovel">
                      {dadosImoveis[it.imovelId]?.foto ? (
                        <img
                          src={imagemOtimizada(dadosImoveis[it.imovelId]!.foto, { width: 240, quality: 70 })}
                          alt={dadosImoveis[it.imovelId]!.rotulo}
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-24 shrink-0 rounded-md border bg-muted object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                          <Home className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 text-sm">
                        <p className="font-medium">{dadosImoveis[it.imovelId]?.rotulo ?? "Imóvel"}</p>
                        <p className="text-muted-foreground">
                          {dadosImoveis[it.imovelId]?.valor ? formatBRL(dadosImoveis[it.imovelId]!.valor) : "Valor não informado"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm mt-1 text-amber-700">Imóvel não informado — clique em Editar para vincular</p>
                  )
                )}
                {it.subtitle && <p className="text-xs text-muted-foreground mt-1">{it.subtitle}</p>}
                {it.notes && <p className="text-sm mt-1 whitespace-pre-wrap">{it.notes}</p>}
              </li>
            );
          })}
        </ol>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && closeEdit()}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing?.kind === "visita" ? "Editar visita" : "Editar captação"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Data e hora</Label>
              <Input type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} />
            </div>
            {editing?.kind === "visita" ? (
              <>
                <div>
                  <Label>Imóvel visitado</Label>
                  <SearchableSelect
                    value={form.imovelId}
                    onChange={(v) => setForm({ ...form, imovelId: v })}
                    options={imoveis.data ?? []}
                    placeholder="Buscar por código ou nome..."
                    emptyLabel="Sem imóvel"
                    loading={imoveis.isLoading}
                  />
                </div>
                <div>
                  <Label>Situação</Label>
                  <Select value={form.estagio} onValueChange={(v) => setForm({ ...form, estagio: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_VISITA.map((st) => <SelectItem key={st} value={st}>{st}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">Marque como Realizada para o imóvel contar como visitado.</p>
                </div>
              </>
            ) : (
              <div>
                <Label>Estágio</Label>
                <Select value={form.estagio} onValueChange={(v) => setForm({ ...form, estagio: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="novo">Novo</SelectItem>
                    <SelectItem value="agendada">Agendada</SelectItem>
                    <SelectItem value="em_andamento">Em andamento</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                    <SelectItem value="cancelada">Cancelada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Observações</Label>
              <Textarea rows={3} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeEdit}>Cancelar</Button>
            <Button onClick={saveEdit} disabled={saving}><Save className="h-4 w-4 mr-1" />Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
