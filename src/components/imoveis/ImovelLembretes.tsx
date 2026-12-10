import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertCircle, BellRing, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/hooks/useRole";
import { fmtDateTime, fromCuiabaInputValue } from "@/lib/datetime";
import { nextTaskCountdown } from "@/lib/tarefas";
import { PRAZOS_LEMBRETE, TITULO_LEMBRETE_DISPONIBILIDADE, prazoLembrete, validarLembrete } from "@/lib/imovelLembretes";

type Lembrete = {
  id: string;
  titulo: string;
  descricao: string | null;
  prazo: string | null;
  status: string;
  responsavel_id: string | null;
};

// Publica o lembrete no Google Agenda do captador (silencioso se ele não tiver a agenda conectada).
const pushAgenda = (id: string, action: "create" | "update" | "delete") =>
  supabase.functions.invoke("gcal-push", { body: { entity_type: "tarefa", entity_id: id, action } }).catch(() => {});

interface Props {
  imovelId: string;
  /** Captador gravado no imóvel: é sempre ele quem recebe o lembrete. */
  captadorId: string | null;
}

export default function ImovelLembretes({ imovelId, captadorId }: Props) {
  const { isAdmin, isGestor } = useRole();
  const [items, setItems] = useState<Lembrete[]>([]);
  const [nomes, setNomes] = useState<Record<string, string>>({});
  const [captadorAtivo, setCaptadorAtivo] = useState<boolean | undefined>(undefined);
  const [prazo, setPrazo] = useState(prazoLembrete(30));
  const [notas, setNotas] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from("tarefas")
      .select("id, titulo, descricao, prazo, status, responsavel_id")
      .eq("imovel_id", imovelId)
      .order("prazo", { ascending: true, nullsFirst: false });
    const lista = (data as Lembrete[]) ?? [];
    setItems(lista);
    const ids = [...new Set([captadorId, ...lista.map((l) => l.responsavel_id)].filter((v): v is string => Boolean(v)))];
    if (!ids.length) { setNomes({}); setCaptadorAtivo(undefined); return; }
    const { data: profs } = await supabase.from("profiles").select("user_id, nome, ativo").in("user_id", ids);
    const lidos = (profs ?? []) as { user_id: string; nome: string | null; ativo: boolean | null }[];
    setNomes(Object.fromEntries(lidos.map((p) => [p.user_id, p.nome || "Sem nome"])));
    const cap = lidos.find((p) => p.user_id === captadorId);
    setCaptadorAtivo(cap ? cap.ativo !== false : undefined);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imovelId, captadorId]);

  const erro = validarLembrete({ captadorId, ...(captadorAtivo === undefined ? {} : { captadorAtivo }), prazo });
  const bloqueado = !captadorId || captadorAtivo === false;

  const criar = async () => {
    if (erro) { toast.error(erro); return; }
    const prazoIso = fromCuiabaInputValue(prazo);
    if (!prazoIso) { toast.error("Informe a data do lembrete."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: saved, error } = await supabase
      .from("tarefas")
      .insert({
        titulo: TITULO_LEMBRETE_DISPONIBILIDADE,
        descricao: notas.trim() || null,
        prazo: prazoIso,
        prioridade: "Média",
        responsavel_id: captadorId,
        imovel_id: imovelId,
        status: "A fazer",
        created_by: user?.id ?? null,
      })
      .select("id")
      .maybeSingle();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    if (saved?.id) pushAgenda(saved.id, "create");
    toast.success("Lembrete criado na agenda do captador");
    setNotas("");
    setPrazo(prazoLembrete(30));
    load();
  };

  const toggle = async (l: Lembrete) => {
    const novo = l.status === "Concluída" ? "A fazer" : "Concluída";
    const { error } = await supabase.from("tarefas").update({ status: novo }).eq("id", l.id);
    if (error) { toast.error(error.message); return; }
    if (l.prazo) pushAgenda(l.id, "update");
    load();
  };

  const excluir = async (id: string) => {
    if (!confirm("Excluir este lembrete?")) return;
    const { error } = await supabase.from("tarefas").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    pushAgenda(id, "delete");
    load();
  };

  const pendentes = items.filter((l) => l.status !== "Concluída");
  const concluidos = items.filter((l) => l.status === "Concluída");

  const renderItem = (l: Lembrete) => {
    const feito = l.status === "Concluída";
    const contagem = !feito && l.prazo ? nextTaskCountdown(l.prazo) : null;
    return (
      <li key={l.id} className="flex items-start gap-3 py-3 border-b last:border-b-0">
        <Checkbox checked={feito} onCheckedChange={() => toggle(l)} className="mt-1" aria-label={feito ? "Reabrir lembrete" : "Concluir lembrete"} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-medium ${feito ? "line-through text-muted-foreground" : ""}`}>{l.titulo}</span>
            {contagem && (
              <Badge variant="outline" className={contagem.tom === "atrasada" ? "bg-rose-500/15 text-rose-700 border-rose-500/30" : contagem.tom === "hoje" ? "bg-amber-500/15 text-amber-700 border-amber-500/30" : ""}>
                {contagem.tom === "atrasada" && <AlertCircle className="h-3 w-3 mr-1" />}{contagem.texto}
              </Badge>
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-x-3">
            {l.prazo && <span>{fmtDateTime(l.prazo)}</span>}
            <span>Captador: {l.responsavel_id ? nomes[l.responsavel_id] ?? "—" : "—"}</span>
          </div>
          {l.descricao && <p className="text-sm mt-1 whitespace-pre-wrap text-muted-foreground">{l.descricao}</p>}
        </div>
        {(isAdmin || isGestor) && (
          <Button type="button" size="sm" variant="ghost" onClick={() => excluir(l.id)} aria-label="Excluir lembrete"><Trash2 className="h-4 w-4" /></Button>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold flex items-center gap-2"><BellRing className="h-4 w-4" /> Lembrete de disponibilidade</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Agende uma ligação para o proprietário para conferir se o imóvel continua disponível. O lembrete entra na agenda do corretor captador.
        </p>
      </div>

      <div className="rounded-md border p-3 space-y-3">
        {bloqueado ? (
          <p className="text-sm text-muted-foreground">{erro}</p>
        ) : (
          <>
            <p className="text-sm">Vai para a agenda de <span className="font-medium">{(captadorId && nomes[captadorId]) || "corretor captador"}</span>.</p>
            <div className="flex flex-wrap gap-2">
              {PRAZOS_LEMBRETE.map((d) => (
                <Button key={d} type="button" size="sm" variant={prazo === prazoLembrete(d) ? "default" : "outline"} onClick={() => setPrazo(prazoLembrete(d))}>
                  em {d} dias
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="lembrete-prazo">Data e hora</Label>
                <Input id="lembrete-prazo" type="datetime-local" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="lembrete-notas">Observações</Label>
              <Textarea id="lembrete-notas" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ex.: proprietário pediu retorno depois da safra" />
            </div>
            <Button type="button" onClick={criar} disabled={saving}>{saving ? "Salvando…" : "Criar lembrete"}</Button>
          </>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum lembrete para este imóvel.</p>
      ) : (
        <>
          {pendentes.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Pendentes</p>
              <ul>{pendentes.map(renderItem)}</ul>
            </div>
          )}
          {concluidos.length > 0 && (
            <details>
              <summary className="text-xs uppercase tracking-wide text-muted-foreground cursor-pointer">Concluídos ({concluidos.length})</summary>
              <ul>{concluidos.map(renderItem)}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
