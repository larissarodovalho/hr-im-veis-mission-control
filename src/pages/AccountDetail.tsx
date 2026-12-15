import { useEffect, useState } from "react";
import { imagemOtimizada, IMG_CARD } from "@/lib/imagemOtimizada";
import { useParams, Link, useNavigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, Pencil, Building2, Phone, Save, FileSignature, Plus, Trash2, MapPin, Target, Home as HomeIcon, Eye, EyeOff, ArrowLeftRight } from "lucide-react";
import EntityDocumentsTab from "@/components/EntityDocumentsTab";
import ContaInteracoesTimeline from "@/components/contas/ContaInteracoesTimeline";
import ContaAgendaQuickAdd from "@/components/contas/ContaAgendaQuickAdd";
import ContaAgendamentosList from "@/components/contas/ContaAgendamentosList";
import ContaTarefas from "@/components/contas/ContaTarefas";
import ContaFechamentos from "@/components/contas/ContaFechamentos";
import ContaPropostas from "@/components/contas/ContaPropostas";
import ContaImoveisVinculados from "@/components/contas/ContaImoveisVinculados";
import ContaFluxoAtendimento from "@/components/contas/ContaFluxoAtendimento";
import AlterarCategoriaDialog, { CategoriaData } from "@/components/contas/AlterarCategoriaDialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { useRole } from "@/hooks/useRole";
import { tempInfo, TEMPERATURAS } from "@/lib/contasTemperatura";
import { ETAPAS, categoriaDe, isEtapaLegado, etapaLabel, CATEGORIA_LABEL } from "@/lib/contasFunil";
import CarteiraTimelineConta from "@/components/carteira/CarteiraTimelineConta";
import CarteiraLoteBadge from "@/components/carteira/CarteiraLoteBadge";
import BaseListaBadge from "@/components/contas/BaseListaBadge";
import StandbyControl, { StandbyBadge } from "@/components/standby/StandbyControl";

type Propriedade = {
  id: string;
  conta_id: string;
  operacao: string | null;
  aptidao: string | null;
  nome_fazenda: string | null;
  regiao: string | null;
  tamanho_ha: number | null;
  valor_negocio: number | null;
  valor_comissao: number | null;
  observacoes: string | null;
};

const OPERACOES = ["Compra", "Venda", "Permuta", "Co-corretagem", "Outro"];
const APTIDOES = ["Agricultura", "Pecuária", "Mista", "Reflorestamento", "Outro"];

import { formatBRL } from "@/lib/format";
const fmtMoney = (v: number | null) => formatBRL(v);

export default function AccountDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/crm/contas");
  };
  const [acc, setAcc] = useState<any>(null);
  const [props, setProps] = useState<Propriedade[]>([]);
  const [imoveisPortfolio, setImoveisPortfolio] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [propEditing, setPropEditing] = useState<Partial<Propriedade> | null>(null);
  const [corretores, setCorretores] = useState<{ user_id: string; nome: string | null }[]>([]);
  const [parceiros, setParceiros] = useState<{ id: string; nome: string }[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [agendaKey, setAgendaKey] = useState(0);
  const { isAdmin } = useRole();

  const load = async () => {
    if (!id) return;
    setLoadError(null);
    try {
      const [{ data: a, error: e1 }, { data: p, error: e2 }, { data: c, error: e3 }, { data: pa }, { data: im, error: e5 }] = await Promise.all([
        supabase.from("contas").select("*").eq("id", id).maybeSingle(),
        supabase.from("conta_propriedades").select("*").eq("conta_id", id).order("created_at", { ascending: false }),
        supabase.from("profiles").select("user_id, nome").eq("ativo", true).order("nome"),
        supabase.from("corretores_parceiros").select("id, nome").eq("ativo", true).order("nome"),
        supabase.from("imoveis").select("id, codigo, titulo, tipo, finalidade, status, valor, cidade, estado, fotos, publicado").eq("proprietario_id", id).order("created_at", { ascending: false }),
      ]);
      if (e1) throw e1;
      if (e2) console.warn("[AccountDetail] propriedades:", e2);
      if (e3) console.warn("[AccountDetail] corretores:", e3);
      if (e5) console.warn("[AccountDetail] imoveis portfolio:", e5);
      setAcc(a);
      setProps((p as Propriedade[]) || []);
      setImoveisPortfolio((im as any) || []);
      setCorretores((c as any) || []);
      setParceiros((pa as any) || []);
    } catch (err: any) {
      console.error("[AccountDetail] load error:", err);
      setLoadError(err?.message || "Erro ao carregar conta");
    }
  };
  useEffect(() => { load(); }, [id]);

  const responsavelNome = acc?.responsavel_id
    ? corretores.find(c => c.user_id === acc.responsavel_id)?.nome ?? null
    : null;
  const criadorNome = acc?.created_by
    ? corretores.find(c => c.user_id === acc.created_by)?.nome ?? null
    : null;

  if (loadError) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-4">
        <button onClick={handleBack} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
        </button>
        <Card className="p-6 max-w-2xl space-y-3">
          <h2 className="font-display text-lg font-semibold">Não foi possível carregar esta conta</h2>
          <p className="text-sm text-muted-foreground">{loadError}</p>
          <Button onClick={load}>Tentar novamente</Button>
        </Card>
      </div>
    );
  }

  if (!acc) return <div className="p-4 sm:p-6 lg:p-8 text-muted-foreground">Carregando…</div>;

  const totalValorProps = props.reduce((s, p) => s + (Number(p.valor_negocio) || 0), 0);
  const totalValorImoveis = imoveisPortfolio.reduce((s, i: any) => s + (Number(i.valor) || 0), 0);
  const totalValor = totalValorProps + totalValorImoveis;
  const totalComissao = props.reduce((s, p) => s + (Number(p.valor_comissao) || 0), 0);
  const totalPropriedades = imoveisPortfolio.length + props.length;

  const categoriaAtual = categoriaDe(acc);
  const listaAtual: "carteira" | "marketing" | "nenhuma" = categoriaAtual ?? "nenhuma";

  const confirmarCategoria = async ({ nova, motivo, reiniciar }: CategoriaData) => {
    const anterior = categoriaAtual;
    const patch: Record<string, any> = { categoria: nova };
    const tags = new Set(((acc.tags ?? []) as string[]).filter((t) => !["carteira", "marketing"].includes(t.toLowerCase())));
    tags.add(nova);
    patch["tags"] = Array.from(tags);
    if (reiniciar) patch["etapa_funil"] = "a_contatar";
    const { error } = await supabase.from("contas").update(patch as any).eq("id", acc.id);
    if (error) { toast.error(error.message); return; }
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("interacoes").insert({
      conta_id: acc.id,
      tipo: "nota",
      descricao: `Categoria alterada de ${anterior ? CATEGORIA_LABEL[anterior] : "Pendente de revisão"} para ${CATEGORIA_LABEL[nova]}. Motivo: ${motivo}.${reiniciar ? " Atendimento reiniciado em A contatar." : " Etapa atual mantida."}`,
      resultado: "transferencia_categoria",
      created_by: user?.id ?? null,
    } as any);
    toast.success(`Conta transferida para ${CATEGORIA_LABEL[nova]}`);
    load();
  };

  const save = async () => {
    if (!editing.nome.trim()) { toast.error("Nome obrigatório"); return; }
    const baseTags = ((acc.tags ?? []) as string[]).filter(
      (t) => t.toLowerCase() !== "carteira" && t.toLowerCase() !== "marketing"
    );
    const novaLista = editing.lista as "carteira" | "marketing" | "nenhuma" | undefined;
    const tags = !novaLista || novaLista === "nenhuma" ? baseTags : [...baseTags, novaLista];
    const { error } = await supabase.from("contas").update({
      categoria: !novaLista || novaLista === "nenhuma" ? null : novaLista,
      nome: editing.nome.trim(),
      email: editing.email?.trim() || null,
      telefone: editing.telefone?.trim() || null,
      endereco: editing.endereco?.trim() || null,
      observacoes: editing.observacoes?.trim() || null,
      status: editing.status || "ativo",
      interesse: editing.interesse || null,
      ramo_atividade: editing.ramo_atividade?.trim() || null,
      temperatura: editing.temperatura || null,
      etapa_funil: editing.etapa_funil || "a_contatar",
      responsavel_id: editing.responsavel_id || null,
      parceiro_origem_id: editing.parceiro_origem_id && editing.parceiro_origem_id !== "none" ? editing.parceiro_origem_id : null,
      tags,
    }).eq("id", acc.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Conta atualizada");
    setEditing(null);
    load();
  };

  const saveProp = async () => {
    if (!propEditing) return;
    const { data: { user } } = await supabase.auth.getUser();
    const payload: any = {
      conta_id: acc.id,
      operacao: propEditing.operacao || null,
      aptidao: propEditing.aptidao || null,
      nome_fazenda: propEditing.nome_fazenda?.trim() || null,
      regiao: propEditing.regiao?.trim() || null,
      tamanho_ha: propEditing.tamanho_ha ? Number(propEditing.tamanho_ha) : null,
      valor_negocio: propEditing.valor_negocio ? Number(propEditing.valor_negocio) : null,
      valor_comissao: propEditing.valor_comissao ? Number(propEditing.valor_comissao) : null,
      observacoes: propEditing.observacoes?.trim() || null,
    };
    let error;
    if (propEditing.id) {
      ({ error } = await supabase.from("conta_propriedades").update(payload).eq("id", propEditing.id));
    } else {
      payload.created_by = user?.id;
      ({ error } = await supabase.from("conta_propriedades").insert(payload));
    }
    if (error) { toast.error(error.message); return; }
    toast.success("Propriedade salva");
    setPropEditing(null);
    load();
  };

  const deleteProp = async (pid: string) => {
    if (!confirm("Excluir esta propriedade?")) return;
    const { error } = await supabase.from("conta_propriedades").delete().eq("id", pid);
    if (error) { toast.error(error.message); return; }
    toast.success("Excluída");
    load();
  };

  const statusBadge = acc.status === "ativo"
    ? "bg-emerald-100 text-emerald-700 border-emerald-200"
    : "bg-muted text-muted-foreground";

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <button onClick={handleBack} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
      </button>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-semibold flex items-center gap-2">
            <Building2 className="h-7 w-7 text-primary" /> {acc.nome}
          </h1>
          <div className="flex items-center gap-3 mt-2 flex-wrap text-sm text-muted-foreground">
            {acc.telefone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {acc.telefone}</span>}
            <Badge variant="outline" className={statusBadge}>{acc.status === "ativo" ? "Ativo" : (acc.status || "Inativo")}</Badge>
            {acc.interesse && (
              <Badge className="bg-amber-500/15 text-amber-700 border-amber-500/30 border text-sm px-2.5 py-1">
                <Target className="h-3.5 w-3.5 mr-1" /> Interesse: {acc.interesse}
              </Badge>
            )}
            {acc.ramo_atividade && (
              <Badge variant="outline" className="bg-indigo-500/15 text-indigo-700 border-indigo-500/30 text-sm px-2.5 py-1">
                Ramo: {acc.ramo_atividade}
              </Badge>
            )}
            {(() => {
              const t = tempInfo(acc.temperatura);
              return t ? (
                <Badge variant="outline" className={`${t.badge} text-sm px-2.5 py-1`}>
                  {t.emoji} {t.label}
                </Badge>
              ) : null;
            })()}
            {listaAtual !== "nenhuma" && (
              <Badge variant="outline" className={listaAtual === "carteira" ? "bg-blue-500/15 text-blue-700 border-blue-500/30" : "bg-pink-500/15 text-pink-700 border-pink-500/30"}>
                {listaAtual === "carteira" ? "Carteira" : "Marketing"}
              </Badge>
            )}
            <BaseListaBadge tags={acc.tags} className="text-sm px-2.5 py-1" />
            <CarteiraLoteBadge contaId={acc.id} />
            <StandbyBadge ate={acc.standby_ate} className="text-sm px-2.5 py-1" />
            {acc.lead_id_origem && <Link to={`/crm/leads/${acc.lead_id_origem}`} className="text-primary hover:underline">Ver lead original</Link>}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Convertido em {format(new Date(acc.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Responsável: <span className="text-foreground font-medium">{responsavelNome || "—"}</span>
            {" · "}
            Criado por: <span className="text-foreground font-medium">{criadorNome || "—"}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <StandbyControl tipo="conta" id={acc.id} responsavelId={acc.responsavel_id} standbyAte={acc.standby_ate} onChange={load} />
          <Button variant="outline" onClick={() => setCatOpen(true)}>
            <ArrowLeftRight className="h-4 w-4 mr-1" /> Alterar categoria
          </Button>
          <Button variant="outline" onClick={() => setEditing({ ...acc, lista: listaAtual })}><Pencil className="h-4 w-4 mr-1" /> Editar dados</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Propriedades</p>
          <p className="text-3xl font-semibold mt-1">{totalPropriedades}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {imoveisPortfolio.length} no portfólio · {props.length} cadastrada{props.length === 1 ? "" : "s"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Valor total dos negócios</p>
          <p className="text-3xl font-semibold mt-1">{totalValor > 0 ? fmtMoney(totalValor) : "—"}</p>
          {totalComissao > 0 && (
            <p className="text-xs text-muted-foreground mt-1">Comissões: {fmtMoney(totalComissao)}</p>
          )}
        </Card>
      </div>

      <ContaFluxoAtendimento conta={acc} corretores={corretores} onChanged={load} />

      <ContaAgendaQuickAdd contaId={acc.id} responsavelId={acc.responsavel_id} onCreated={() => { load(); setAgendaKey((k) => k + 1); }} />

      <Card className="p-5">
        <ContaAgendamentosList contaId={acc.id} refreshKey={agendaKey} />
      </Card>

      <Card className="p-5">
        <ContaTarefas contaId={acc.id} responsavelId={acc.responsavel_id} />
      </Card>

      <ContaPropostas contaId={acc.id} />

      <ContaImoveisVinculados contaId={acc.id} />

      <ContaFechamentos contaId={acc.id} />

      <CarteiraTimelineConta contaId={acc.id} />


      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <HomeIcon className="h-5 w-5 text-primary" /> Imóveis no portfólio
            <Badge variant="secondary" className="ml-1 text-[10px]">{imoveisPortfolio.length}</Badge>
          </h2>
          <Button variant="outline" size="sm" asChild>
            <Link to="/crm/imoveis"><Plus className="h-4 w-4 mr-1" /> Cadastrar imóvel</Link>
          </Button>
        </div>
        {imoveisPortfolio.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">
            Nenhum imóvel deste cliente no portfólio. Cadastre em <Link to="/crm/imoveis" className="text-primary underline">Imóveis</Link> selecionando este cliente como proprietário.
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {imoveisPortfolio.map((i) => {
              const publicado = i.publicado ?? true;
              return (
                <Link key={i.id} to="/crm/imoveis" className="block group">
                  <Card className="overflow-hidden transition hover:border-primary/50 hover:shadow-md">
                    <div className="relative">
                      {i.fotos?.[0] ? (
                        <img src={imagemOtimizada(i.fotos[0], IMG_CARD)} alt={i.titulo} loading="lazy" decoding="async" className="w-full aspect-[3/2] object-cover bg-muted" />
                      ) : (
                        <div className="w-full aspect-[3/2] bg-muted flex items-center justify-center text-muted-foreground">
                          <HomeIcon className="h-8 w-8 opacity-30" />
                        </div>
                      )}
                      <Badge className="absolute top-1.5 left-1.5 text-[10px]" variant="outline">{i.status}</Badge>
                      <span className={`absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                        publicado
                          ? "bg-emerald-500/90 text-white border-emerald-600"
                          : "bg-zinc-700/90 text-white border-zinc-800"
                      }`}>
                        {publicado ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {publicado ? "Publicado" : "Oculto"}
                      </span>
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="font-semibold text-sm leading-tight truncate group-hover:text-primary">{i.titulo}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {i.cidade}{i.estado && ` · ${i.estado}`}{i.codigo && ` · ${i.codigo}`}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <Badge variant="secondary" className="text-[10px]">{i.finalidade} · {i.tipo}</Badge>
                        <span className="font-semibold text-primary text-sm">{fmtMoney(i.valor)}</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold">Propriedades / Negócios</h2>
          <Button onClick={() => setPropEditing({})}><Plus className="h-4 w-4 mr-1" /> Adicionar propriedade</Button>
        </div>

        {props.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">Nenhuma propriedade cadastrada.</Card>
        ) : (
          <div className="space-y-3">
            {props.map(p => (
              <Card key={p.id} className="p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {p.operacao && <Badge variant="secondary">{p.operacao}</Badge>}
                    {p.aptidao && <Badge variant="outline">{p.aptidao}</Badge>}
                    <span className="font-semibold">{p.nome_fazenda || "Sem nome"}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setPropEditing(p)}><Pencil className="h-4 w-4" /></Button>
                    {isAdmin && <Button size="sm" variant="ghost" onClick={() => deleteProp(p.id)}><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                </div>
                {p.regiao && <p className="text-sm text-muted-foreground inline-flex items-center gap-1 mt-1"><MapPin className="h-3.5 w-3.5" /> {p.regiao}</p>}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Tamanho</p>
                    <p className="text-sm">{p.tamanho_ha ? `${p.tamanho_ha} ha` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Valor</p>
                    <p className="text-sm">{fmtMoney(p.valor_negocio)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Comissão</p>
                    <p className="text-sm">{fmtMoney(p.valor_comissao)}</p>
                  </div>
                </div>
                {p.observacoes && <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap">{p.observacoes}</p>}
              </Card>
            ))}
          </div>
        )}
      </div>

      <Card className="p-5">
        <ContaInteracoesTimeline contaId={acc.id} />
      </Card>

      {acc.endereco && (
        <Card className="p-5">
          <h3 className="font-display text-lg font-semibold mb-2">Endereço</h3>
          <p className="text-sm text-muted-foreground">{acc.endereco}</p>
        </Card>
      )}
      {acc.observacoes && (
        <Card className="p-5">
          <h3 className="font-display text-lg font-semibold mb-2">Observações</h3>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{acc.observacoes}</p>
        </Card>
      )}

      <Card className="p-5">
        <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
          <FileSignature className="h-5 w-5" /> Documentos
        </h3>
        <EntityDocumentsTab contaId={acc.id} defaultSigner={{ name: acc.nome, email: acc.email }} />
      </Card>

      <AlterarCategoriaDialog
        contaNome={acc.nome}
        categoriaAtual={categoriaAtual}
        open={catOpen}
        onOpenChange={setCatOpen}
        onConfirm={confirmarCategoria}
      />

      <Dialog open={!!editing} onOpenChange={o => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar conta</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div><Label>Nome*</Label><Input value={editing.nome} onChange={e => setEditing({ ...editing, nome: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Telefone</Label><Input value={editing.telefone ?? ""} onChange={e => setEditing({ ...editing, telefone: e.target.value })} /></div>
                <div><Label>Email</Label><Input value={editing.email ?? ""} onChange={e => setEditing({ ...editing, email: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Status</Label>
                  <Select value={editing.status || "ativo"} onValueChange={v => setEditing({ ...editing, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Interesse</Label>
                  <Select value={editing.interesse || "none"} onValueChange={v => setEditing({ ...editing, interesse: v === "none" ? null : v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Não definido</SelectItem>
                      <SelectItem value="Comprar">Comprar</SelectItem>
                      <SelectItem value="Vender">Vender</SelectItem>
                      <SelectItem value="Alugar">Alugar</SelectItem>
                      <SelectItem value="Incorporar">Incorporar</SelectItem>
                      <SelectItem value="Investimento">Investimento</SelectItem>
                      <SelectItem value="Ocasião de oportunidade">Ocasião de oportunidade</SelectItem>
                      <SelectItem value="Permuta">Permuta</SelectItem>
                      <SelectItem value="Arquiteto">Arquiteto</SelectItem>
                      <SelectItem value="Construtor">Construtor</SelectItem>
                      <SelectItem value="Corretor parceiro">Corretor parceiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Ramo de atividade</Label>
                  <Input
                    placeholder="Ex: Agronegócio, Construção…"
                    value={editing.ramo_atividade ?? ""}
                    onChange={e => setEditing({ ...editing, ramo_atividade: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Temperatura</Label>
                  <Select
                    value={editing.temperatura || "none"}
                    onValueChange={v => setEditing({ ...editing, temperatura: v === "none" ? null : v })}
                  >
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Não definida</SelectItem>
                      {TEMPERATURAS.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.emoji} {t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Responsável</Label>
                <Select
                  value={editing.responsavel_id || "none"}
                  onValueChange={v => setEditing({ ...editing, responsavel_id: v === "none" ? null : v })}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem responsável</SelectItem>
                    {corretores.map(c => (
                      <SelectItem key={c.user_id} value={c.user_id}>{c.nome || "Sem nome"}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Etapa do funil</Label>
                <Select
                  value={editing.etapa_funil || "a_contatar"}
                  onValueChange={v => setEditing({ ...editing, etapa_funil: v })}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {editing.etapa_funil && isEtapaLegado(editing.etapa_funil) && (
                      <SelectItem value={editing.etapa_funil}>{etapaLabel(editing.etapa_funil)} (legado)</SelectItem>
                    )}
                    {ETAPAS.map(e => (
                      <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Lista</Label>
                <Select value={editing.lista || "nenhuma"} onValueChange={v => setEditing({ ...editing, lista: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhuma">Sem lista</SelectItem>
                    <SelectItem value="carteira">Carteira</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Trazido pelo parceiro</Label>
                <Select
                  value={editing.parceiro_origem_id || "none"}
                  onValueChange={v => setEditing({ ...editing, parceiro_origem_id: v === "none" ? null : v })}
                >
                  <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {parceiros.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Endereço</Label><Input value={editing.endereco ?? ""} onChange={e => setEditing({ ...editing, endereco: e.target.value })} /></div>
              <div><Label>Observações</Label><Textarea rows={3} value={editing.observacoes ?? ""} onChange={e => setEditing({ ...editing, observacoes: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={save}><Save className="h-4 w-4 mr-1" />Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!propEditing} onOpenChange={o => !o && setPropEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{propEditing?.id ? "Editar propriedade" : "Nova propriedade"}</DialogTitle></DialogHeader>
          {propEditing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Operação</Label>
                  <Select value={propEditing.operacao || ""} onValueChange={v => setPropEditing({ ...propEditing, operacao: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>{OPERACOES.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Aptidão</Label>
                  <Select value={propEditing.aptidao || ""} onValueChange={v => setPropEditing({ ...propEditing, aptidao: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>{APTIDOES.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Nome da fazenda</Label><Input value={propEditing.nome_fazenda ?? ""} onChange={e => setPropEditing({ ...propEditing, nome_fazenda: e.target.value })} /></div>
              <div><Label>Região / Cidade-UF</Label><Input value={propEditing.regiao ?? ""} onChange={e => setPropEditing({ ...propEditing, regiao: e.target.value })} placeholder="Ex: Sinop-MT" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Tamanho (ha)</Label><Input type="number" value={propEditing.tamanho_ha ?? ""} onChange={e => setPropEditing({ ...propEditing, tamanho_ha: e.target.value as any })} /></div>
                <div><Label>Valor (R$)</Label><Input type="number" value={propEditing.valor_negocio ?? ""} onChange={e => setPropEditing({ ...propEditing, valor_negocio: e.target.value as any })} /></div>
                <div><Label>Comissão (R$)</Label><Input type="number" value={propEditing.valor_comissao ?? ""} onChange={e => setPropEditing({ ...propEditing, valor_comissao: e.target.value as any })} /></div>
              </div>
              <div><Label>Observações</Label><Textarea rows={3} value={propEditing.observacoes ?? ""} onChange={e => setPropEditing({ ...propEditing, observacoes: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPropEditing(null)}>Cancelar</Button>
            <Button onClick={saveProp}><Save className="h-4 w-4 mr-1" />Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
