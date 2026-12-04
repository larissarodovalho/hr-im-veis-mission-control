import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ArrowDown, ArrowUp, Loader2, Repeat } from "lucide-react";
import { toast } from "sonner";
import { CorretorRodizio, filaDoRodizio, proximoDoRodizio } from "@/lib/chatwoot";

type Linha = CorretorRodizio & { email: string | null; cargo: string | null };
type Alteracao = { user_id: string; patch: Partial<Pick<Linha, "chatwoot_agent_id" | "participa_rodizio" | "ordem_rodizio">> };

const QUERY_KEY = ["rodizio-whatsapp"];

async function carregar() {
  const [perfis, estado] = await Promise.all([
    supabase
      .from("profiles")
      .select("user_id, nome, email, cargo, ativo, chatwoot_agent_id, participa_rodizio, ordem_rodizio")
      .eq("ativo", true)
      .order("nome"),
    supabase.from("chatwoot_rodizio_estado").select("ultimo_corretor_id, ultima_ordem").eq("id", 1).maybeSingle(),
  ]);
  if (perfis.error) throw perfis.error;
  if (estado.error) throw estado.error;
  return { corretores: (perfis.data ?? []) as Linha[], estado: estado.data };
}

/** Renumera a fila em 1..n e devolve só o que mudou. */
function renumerar(fila: Linha[]): Alteracao[] {
  return fila
    .map((c, i) => ({ c, ordem: i + 1 }))
    .filter(({ c, ordem }) => c.ordem_rodizio !== ordem)
    .map(({ c, ordem }) => ({ user_id: c.user_id, patch: { ordem_rodizio: ordem } }));
}

export default function RodizioWhatsappTab() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: QUERY_KEY, queryFn: carregar });

  const salvar = useMutation({
    mutationFn: async (alteracoes: Alteracao[]) => {
      for (const a of alteracoes) {
        const { error } = await supabase.from("profiles").update(a.patch).eq("user_id", a.user_id);
        if (error) throw error;
      }
    },
    onError: (e: any) =>
      toast.error(e?.code === "23505" ? "Esse ID de agente já está em uso por outro usuário." : e?.message ?? "Não foi possível salvar"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });

  const corretores = data?.corretores ?? [];
  const fila = useMemo(() => filaDoRodizio(corretores), [corretores]);
  const fora = useMemo(() => corretores.filter((c) => !fila.includes(c)), [corretores, fila]);
  const proximo = proximoDoRodizio(corretores, data?.estado?.ultimo_corretor_id ?? null, data?.estado?.ultima_ordem ?? null);
  const ultimo = corretores.find((c) => c.user_id === data?.estado?.ultimo_corretor_id);

  const alternar = (c: Linha, participa: boolean) => {
    if (participa) {
      if (c.chatwoot_agent_id == null) return toast.error("Informe o ID do agente no Chatwoot antes de incluir no rodízio.");
      salvar.mutate([{ user_id: c.user_id, patch: { participa_rodizio: true, ordem_rodizio: fila.length + 1 } }]);
    } else {
      salvar.mutate([
        { user_id: c.user_id, patch: { participa_rodizio: false, ordem_rodizio: null } },
        ...renumerar(fila.filter((f) => f.user_id !== c.user_id)),
      ]);
    }
    return undefined;
  };

  const mover = (indice: number, direcao: -1 | 1) => {
    const destino = indice + direcao;
    if (destino < 0 || destino >= fila.length) return;
    const nova = [...fila];
    [nova[indice], nova[destino]] = [nova[destino]!, nova[indice]!];
    salvar.mutate(renumerar(nova));
  };

  const salvarAgente = (c: Linha, valor: string) => {
    const limpo = valor.trim();
    const agente = limpo === "" ? null : Number(limpo);
    if (agente !== null && (!Number.isInteger(agente) || agente <= 0)) return toast.error("O ID do agente deve ser um número.");
    if (agente === c.chatwoot_agent_id) return;
    if (agente === null && c.participa_rodizio) {
      salvar.mutate([
        { user_id: c.user_id, patch: { chatwoot_agent_id: null, participa_rodizio: false, ordem_rodizio: null } },
        ...renumerar(fila.filter((f) => f.user_id !== c.user_id)),
      ]);
    } else {
      salvar.mutate([{ user_id: c.user_id, patch: { chatwoot_agent_id: agente } }]);
    }
    return undefined;
  };

  const linha = (c: Linha, posicao: number | null) => (
    <div key={c.user_id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
      <div className="flex w-16 items-center gap-1">
        {posicao !== null ? (
          <>
            <Badge variant="secondary" className="tabular-nums">{posicao + 1}º</Badge>
            <div className="flex flex-col">
              <Button variant="ghost" size="icon" className="h-5 w-5" disabled={posicao === 0 || salvar.isPending}
                onClick={() => mover(posicao, -1)} aria-label={`Subir ${c.nome ?? ""}`}>
                <ArrowUp className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-5 w-5" disabled={posicao === fila.length - 1 || salvar.isPending}
                onClick={() => mover(posicao, 1)} aria-label={`Descer ${c.nome ?? ""}`}>
                <ArrowDown className="h-3 w-3" />
              </Button>
            </div>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">Fora</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {c.nome?.trim() || c.email}
          {proximo?.user_id === c.user_id && <Badge className="ml-2">Próximo a receber</Badge>}
        </p>
        <p className="truncate text-xs text-muted-foreground">{[c.cargo?.trim(), c.email].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted-foreground" htmlFor={`agente-${c.user_id}`}>ID no Chatwoot</label>
        <Input
          id={`agente-${c.user_id}`}
          key={`${c.user_id}-${c.chatwoot_agent_id ?? ""}`}
          defaultValue={c.chatwoot_agent_id ?? ""}
          inputMode="numeric"
          placeholder="—"
          className="h-8 w-28"
          onBlur={(e) => salvarAgente(c, e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Participa</span>
        <Switch
          checked={c.participa_rodizio}
          disabled={salvar.isPending}
          onCheckedChange={(v) => alternar(c, v)}
          aria-label={`${c.nome ?? ""} participa do rodízio`}
        />
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Repeat className="h-5 w-5" /> Rodízio do WhatsApp</CardTitle>
        <CardDescription>
          Cada novo contato que chega pelo WhatsApp (Chatwoot) vai para o próximo corretor da fila. Quem já tem corretor continua com ele.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando…</div>}
        {error && <p className="text-sm text-destructive">Não foi possível carregar o rodízio.</p>}
        {data && (
          <>
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <p><span className="text-muted-foreground">Último que recebeu:</span> <strong>{ultimo?.nome?.trim() || "ninguém ainda"}</strong></p>
              <p><span className="text-muted-foreground">Próximo a receber:</span> <strong>{proximo?.nome?.trim() || "nenhum corretor na fila"}</strong></p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Na fila</h4>
              {fila.length === 0 && <p className="text-sm text-muted-foreground">Nenhum corretor participando. Novos contatos entram sem responsável.</p>}
              {fila.map((c, i) => linha(c, i))}
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Fora do rodízio</h4>
              {fora.map((c) => linha(c, null))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
