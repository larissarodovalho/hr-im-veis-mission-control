import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileSpreadsheet, Loader2, Repeat, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fmtDayMonthTime } from "@/lib/datetime";
import { OPCOES_DIAS, cotaDoDia, diasParaConcluir, opcaoDias, type ConfigFila } from "@/lib/filaRodizio";
import ImportarContasDialog from "@/components/contas/ImportarContasDialog";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Chamado depois de importar uma lista, para a tela de Contas recarregar. */
  onImported: () => void;
}

type Item = {
  id: string;
  lista: string;
  liberado_em: string | null;
  corretor_id: string | null;
  contas: { nome: string; telefone: string | null } | null;
};

const QUERY_KEY = ["fila-rodizio"];
const CAMPOS_ITEM = "id, lista, liberado_em, corretor_id, contas(nome, telefone)";

async function carregar() {
  const itens = () => supabase.from("fila_rodizio_itens");
  const [config, aguardando, liberados, proximos, ultimos, perfis, papeis] = await Promise.all([
    supabase.from("fila_rodizio_config").select("ativa, quantidade_dia, por_corretor, dias_semana").maybeSingle(),
    itens().select("id", { count: "exact", head: true }).is("liberado_em", null),
    itens().select("id", { count: "exact", head: true }).not("liberado_em", "is", null),
    itens().select(CAMPOS_ITEM).is("liberado_em", null).order("posicao").limit(30),
    itens().select(CAMPOS_ITEM).not("liberado_em", "is", null).order("liberado_em", { ascending: false }).limit(30),
    supabase.from("profiles").select("user_id, nome, ativo, participa_rodizio, chatwoot_agent_id"),
    supabase.from("user_roles").select("user_id").eq("role", "corretor"),
  ]);
  for (const r of [config, aguardando, liberados, proximos, ultimos, perfis, papeis]) {
    if (r.error) throw r.error;
  }
  const corretores = new Set((papeis.data ?? []).map((p) => p.user_id));
  const nomes = new Map((perfis.data ?? []).map((p) => [p.user_id, p.nome?.trim() || "Corretor"]));
  const naFila = (perfis.data ?? []).filter(
    (p) => p.ativo && p.participa_rodizio && p.chatwoot_agent_id != null && corretores.has(p.user_id),
  ).length;
  return {
    config: config.data as ConfigFila | null,
    aguardando: aguardando.count ?? 0,
    liberados: liberados.count ?? 0,
    proximos: (proximos.data ?? []) as unknown as Item[],
    ultimos: (ultimos.data ?? []) as unknown as Item[],
    nomes,
    naFila,
  };
}

export default function FilaRodizioDialog({ open, onOpenChange, onImported }: Props) {
  const queryClient = useQueryClient();
  const [importOpen, setImportOpen] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: QUERY_KEY, queryFn: carregar, enabled: open });
  const recarregar = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  const salvar = useMutation({
    mutationFn: async (patch: Partial<ConfigFila>) => {
      const { data: auth } = await supabase.auth.getUser();
      const { error: erro } = await supabase
        .from("fila_rodizio_config")
        .update({ ...patch, updated_by: auth.user?.id ?? null, updated_at: new Date().toISOString() })
        .eq("id", true);
      if (erro) throw erro;
    },
    onSuccess: () => { toast.success("Configuração da fila salva"); recarregar(); },
    onError: () => toast.error("Não foi possível salvar a configuração da fila"),
  });

  const retirar = useMutation({
    mutationFn: async (id: string) => {
      const { error: erro } = await supabase.from("fila_rodizio_itens").delete().eq("id", id);
      if (erro) throw erro;
    },
    onSuccess: () => { toast.success("Cliente retirado da fila; a conta continua cadastrada"); recarregar(); },
    onError: () => toast.error("Não foi possível retirar o cliente da fila"),
  });

  const cfg = data?.config;
  const cota = cfg ? cotaDoDia(cfg, data?.naFila ?? 0) : 0;
  const dias = diasParaConcluir(data?.aguardando ?? 0, cfg?.ativa ? cota : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-primary" /> Fila do rodízio
          </DialogTitle>
          <DialogDescription>
            A lista importada entra inteira em Contas. Todo dia de liberação, às 7h30, os próximos clientes
            aparecem em Leads › Novo Lead para os corretores do rodízio.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando a fila…
          </div>
        )}
        {error && <p className="py-6 text-sm text-destructive">Não foi possível carregar a fila do rodízio.</p>}

        {data && cfg && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Resumo titulo="Aguardando" valor={String(data.aguardando)} />
              <Resumo titulo="Já liberados" valor={String(data.liberados)} />
              <Resumo titulo="Por dia" valor={cfg.ativa ? String(cota) : "Pausada"} />
              <Resumo
                titulo="Dias para concluir"
                valor={dias === null ? "—" : String(dias)}
              />
            </div>

            {data.naFila === 0 && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                Nenhum corretor ativo participa do rodízio agora, então ninguém será liberado. Ajuste em
                Configurações › Rodízio WhatsApp.
              </p>
            )}

            <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <div>
                  <Label htmlFor="fila-ativa">Liberação automática</Label>
                  <p className="text-xs text-muted-foreground">Desligue para pausar sem perder a fila.</p>
                </div>
                <Switch
                  id="fila-ativa"
                  checked={cfg.ativa}
                  disabled={salvar.isPending}
                  onCheckedChange={(v) => salvar.mutate({ ativa: v })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fila-quantidade">Clientes por dia</Label>
                <Input
                  id="fila-quantidade"
                  key={cfg.quantidade_dia}
                  type="number"
                  min={1}
                  max={100}
                  defaultValue={cfg.quantidade_dia}
                  className="h-9"
                  onBlur={(e) => {
                    const n = Math.round(Number(e.target.value));
                    if (!Number.isFinite(n) || n < 1 || n > 100) {
                      toast.error("Informe uma quantidade entre 1 e 100");
                      e.target.value = String(cfg.quantidade_dia);
                      return;
                    }
                    if (n !== cfg.quantidade_dia) salvar.mutate({ quantidade_dia: n });
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label>Essa quantidade é</Label>
                <Select
                  value={cfg.por_corretor ? "corretor" : "total"}
                  onValueChange={(v) => salvar.mutate({ por_corretor: v === "corretor" })}
                >
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="total">No total, dividida entre os corretores</SelectItem>
                    <SelectItem value="corretor">Para cada corretor do rodízio</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Dias de liberação</Label>
                <Select
                  value={opcaoDias(cfg.dias_semana)}
                  onValueChange={(v) => {
                    const opcao = OPCOES_DIAS.find((o) => o.id === v);
                    if (opcao) salvar.mutate({ dias_semana: opcao.dias });
                  }}
                >
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPCOES_DIAS.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="mr-1 h-4 w-4" /> Importar lista de clientes
            </Button>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">Próximos da fila</h3>
              {data.proximos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ninguém aguardando. Importe uma lista para começar.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {data.proximos.map((i, n) => (
                    <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate"><span className="text-muted-foreground tabular-nums">{n + 1}.</span> {i.contas?.nome ?? "Conta removida"}</p>
                        <p className="truncate text-xs text-muted-foreground">{[i.contas?.telefone, i.lista].filter(Boolean).join(" · ")}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        disabled={retirar.isPending}
                        onClick={() => retirar.mutate(i.id)}
                        aria-label={`Retirar ${i.contas?.nome ?? "cliente"} da fila`}
                      >
                        <X className="mr-1 h-3 w-3" /> Retirar
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {data.aguardando > data.proximos.length && (
                <p className="text-xs text-muted-foreground">e mais {data.aguardando - data.proximos.length} na sequência.</p>
              )}
            </section>

            {data.ultimos.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Últimos liberados</h3>
                <ul className="divide-y rounded-lg border">
                  {data.ultimos.map((i) => (
                    <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="truncate">{i.contas?.nome ?? "Conta removida"}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {i.liberado_em ? fmtDayMonthTime(i.liberado_em) : ""} · {i.lista}
                        </p>
                      </div>
                      <Badge variant="secondary" className="shrink-0">
                        {(i.corretor_id && data.nomes.get(i.corretor_id)) || "Sem corretor"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <ImportarContasDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={() => { recarregar(); onImported(); }}
          filaRodizio
        />
      </DialogContent>
    </Dialog>
  );
}

function Resumo({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p className="font-display text-xl font-semibold tabular-nums">{valor}</p>
    </div>
  );
}
