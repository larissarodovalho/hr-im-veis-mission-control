// Regra de status do imóvel:
// O campo `imoveis.status` permanece "Disponível" enquanto houver propostas em análise
// ou em fechamento. As abas "Em Proposta" e "Em Fechamento" abaixo são derivadas das
// propostas vinculadas, sem alterar o status do imóvel. O status só muda para "Vendido"
// na confirmação da venda (confirmarVenda / NovaVendaDialog). O site público
// (`imoveis_public`) filtra por status = 'Disponível', então o imóvel continua visível
// no site durante todo o ciclo de proposta/fechamento.
import { useEffect, useMemo, useState } from "react";
import { imagemOtimizada, IMG_CARD } from "@/lib/imagemOtimizada";
import { formatBRL } from "@/lib/format";
import { Link, useSearchParams } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { consultarProprietariosImoveis, proprietarioCorresponde, type ProprietarioImovel } from "@/lib/imovelProprietarios";
import ProprietarioContato from "@/components/imoveis/ProprietarioContato";
import PrecoImovel from "@/components/imoveis/PrecoImovel";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gerarPdfApresentacao, carregarConfigApresentacao } from "@/lib/imovelPdf";
import { Search, Home as HomeIcon, Plus, Pencil, CheckCircle2, Trophy, FileText, Handshake, XCircle, FileSignature, Undo2, FileDown, History, Eye, EyeOff, Info, Share2, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import NovoImovelDialog from "@/components/imoveis/NovoImovelDialog";
import EditarImovelDialog from "@/components/imoveis/EditarImovelDialog";
import NovaPropostaDialog from "@/components/imoveis/NovaPropostaDialog";
import ImovelHistoricoDrawer from "@/components/imoveis/ImovelHistoricoDrawer";
import DetalhesImovelDialog from "@/components/imoveis/DetalhesImovelDialog";
import CompartilharImovelDialog from "@/components/imoveis/CompartilharImovelDialog";
import SelecaoImoveisAcoes from "@/components/imoveis/SelecaoImoveisAcoes";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FORMAS_PAGAMENTO } from "@/components/imoveis/FormasPagamento";
import VendidosTab from "@/pages/imoveis/VendidosTab";
import ParceirosTab from "@/pages/imoveis/ParceirosTab";
import LinksCompartilhadosTab from "@/pages/imoveis/LinksCompartilhadosTab";

import CaptacaoTab from "@/pages/imoveis/CaptacaoTab";


type Imovel = any;
type Proposta = any;
type Lead = any;

const statusLower = (s?: string) => (s || "").toLowerCase();
const isEmAnalise = (p: Proposta) => ["em análise", "em analise"].includes(statusLower(p.status));
const isAceita = (p: Proposta) => statusLower(p.status) === "aceita";

export default function Imoveis() {
  const { isAdmin, isGestor, isMarketing, profile } = useAuth();
  const canEdit = isAdmin || isGestor || isMarketing;
  const { roles } = useAuth();
  const canCreate = canEdit || roles.includes("corretor");
  const [items, setItems] = useState<Imovel[]>([]);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [leads, setLeads] = useState<Record<string, Lead>>({});
  const [search, setSearch] = useState("");
  const [openNew, setOpenNew] = useState(false);
  const [editing, setEditing] = useState<Imovel | null>(null);
  const [propostaFor, setPropostaFor] = useState<Imovel | null>(null);
  const [histFor, setHistFor] = useState<Imovel | null>(null);
  const [viewing, setViewing] = useState<Imovel | null>(null);
  const [sharing, setSharing] = useState<Imovel | null>(null);
  // Seleção múltipla (Etapa 11): monta um único link com vários imóveis
  const MAX_SELECAO = 20;
  const [selMode, setSelMode] = useState(false);
  const [selIds, setSelIds] = useState<string[]>([]);
  const [sharingSelecao, setSharingSelecao] = useState(false);
  const toggleSel = (id: string) => {
    setSelIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_SELECAO) { toast.error(`Máximo de ${MAX_SELECAO} imóveis por link`); return prev; }
      return [...prev, id];
    });
  };

  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [proprietarios, setProprietarios] = useState<Record<string, ProprietarioImovel>>({});
  const [pdfId, setPdfId] = useState<string | null>(null);
  const baixarPdf = async (i: Imovel) => {
    setPdfId(i.id);
    try {
      const cfg = await carregarConfigApresentacao(i.id);
      await gerarPdfApresentacao(i, cfg, { nome: profile?.nome!, telefone: profile?.telefone!, email: profile?.email! });
    } catch (e: any) {
      toast.error(e?.message || "Erro ao gerar o PDF");
    } finally {
      setPdfId(null);
    }
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "disponiveis";
  const setTab = (v: string) => {
    const next = new URLSearchParams(searchParams);
    if (v === "disponiveis") next.delete("tab"); else next.set("tab", v);
    setSearchParams(next, { replace: false });
  };
  const [anoFiltro, setAnoFiltro] = useState<string>("all");
  const [mesFiltro, setMesFiltro] = useState<string>("all");
  const [captadorFiltro, setCaptadorFiltro] = useState<string>("all");
  const [faixaValor, setFaixaValor] = useState<string>("all");
  const [bairroFiltro, setBairroFiltro] = useState<string>("");
  const [proprietarioFiltro, setProprietarioFiltro] = useState<string>("");
  const [pagFiltro, setPagFiltro] = useState<string[]>([]);
  const [anosMinFiltro, setAnosMinFiltro] = useState<number | null>(null);

  const load = async () => {
    const [imRes, prRes, ldRes] = await Promise.all([
      supabase.from("imoveis").select("*").order("created_at", { ascending: false }),
      supabase.from("propostas").select("*").order("created_at", { ascending: false }),
      supabase.from("leads").select("id,nome,telefone,email"),
    ]);
    setItems(imRes.data ?? []);
    setPropostas(prRes.data ?? []);
    const lm: Record<string, Lead> = {};
    (ldRes.data ?? []).forEach((l: any) => { lm[l.id] = l; });
    setLeads(lm);
    try {
      setProprietarios(await consultarProprietariosImoveis((imRes.data ?? []).map(i => i.id)));
    } catch {
      setProprietarios({});
      toast.error("Não foi possível consultar os proprietários dos imóveis.");
    }
  };

  useEffect(() => {
    load();
    supabase.from("profiles").select("user_id,nome").then(({ data }) => {
      const map: Record<string, string> = {};
      (data ?? []).forEach((p: any) => { if (p.user_id) map[p.user_id] = p.nome || "Sem nome"; });
      setProfiles(map);
    });
  }, []);

  const fmt = (n: number | null | undefined) => formatBRL(n);

  const matchesSearch = (i: Imovel) =>
    !search ||
    i.titulo?.toLowerCase().includes(search.toLowerCase()) ||
    i.cidade?.toLowerCase().includes(search.toLowerCase()) ||
    i.codigo?.toLowerCase().includes(search.toLowerCase());

  const matchesData = (i: Imovel) => {
    if (anoFiltro === "all" && mesFiltro === "all") return true;
    if (!i.created_at) return false;
    const d = new Date(i.created_at);
    if (anoFiltro !== "all" && d.getFullYear() !== Number(anoFiltro)) return false;
    if (mesFiltro !== "all" && d.getMonth() + 1 !== Number(mesFiltro)) return false;
    return true;
  };

  const anosDisponiveis = useMemo(() => {
    const set = new Set<number>();
    items.forEach((i) => { if (i.created_at) set.add(new Date(i.created_at).getFullYear()); });
    return Array.from(set).sort((a, b) => b - a);
  }, [items]);

  const captadoresDisponiveis = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => { if (i.corretor_captador_id) set.add(i.corretor_captador_id); });
    return Array.from(set).map((id) => ({ id, nome: profiles[id] || "—" })).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [items, profiles]);

  const matchesCaptador = (i: Imovel) =>
    captadorFiltro === "all" || i.corretor_captador_id === captadorFiltro;

  const FAIXAS_VALOR: Record<string, [number, number | null]> = {
    "0-500000": [0, 500000],
    "500000-1000000": [500000, 1000000],
    "1000000-2000000": [1000000, 2000000],
    "2000000-5000000": [2000000, 5000000],
    "5000000-10000000": [5000000, 10000000],
    "10000000-20000000": [10000000, 20000000],
    "20000000+": [20000000, null],
  };

  const matchesValor = (i: Imovel) => {
    if (faixaValor === "all") return true;
    const range = FAIXAS_VALOR[faixaValor];
    if (!range) return true;
    const v = Number(i.valor) || 0;
    const [min, max] = range;
    if (v < min) return false;
    if (max !== null && v > max) return false;
    return true;
  };

  const matchesPag = (i: Imovel) => {
    if (pagFiltro.length === 0) return true;
    const fp: string[] = (i as any).formas_pagamento ?? [];
    return pagFiltro.some((p) => {
      if (!fp.includes(p)) return false;
      if (p === "anual" && anosMinFiltro) return ((i as any).pagamento_anual_anos ?? 0) >= anosMinFiltro;
      return true;
    });
  };
  const matchesBairro = (i: Imovel) => {
    if (!bairroFiltro.trim()) return true;
    const q = bairroFiltro.toLowerCase();
    return (
      (i.bairro || "").toLowerCase().includes(q) ||
      (i.endereco || "").toLowerCase().includes(q) ||
      (i.complemento || "").toLowerCase().includes(q)
    );
  };

  const propostasByImovel = useMemo(() => {
    const m: Record<string, Proposta[]> = {};
    propostas.forEach(p => {
      if (!p.imovel_id) return;
      (m[p.imovel_id] ||= []).push(p);
    });
    return m;
  }, [propostas]);

  const isVendido = (i: Imovel) => statusLower(i.status) === "vendido";
  const isInativo = (i: Imovel) => ["inativo", "indisponível", "indisponivel"].includes(statusLower(i.status));
  const isNaoPublicado = (i: Imovel) => !(i.publicado ?? true);

  // Classificação por estágio
  const stage = (i: Imovel): "vendido" | "fechamento" | "proposta" | "inativo" | "disponivel" => {
    if (isVendido(i)) return "vendido";
    const ps = propostasByImovel[i.id] || [];
    if (ps.some(isAceita)) return "fechamento";
    if (ps.some(isEmAnalise)) return "proposta";
    if (isInativo(i)) return "inativo";
    return "disponivel";
  };

  const passa = (i: Imovel) =>
    matchesSearch(i) && matchesData(i) && matchesCaptador(i) && matchesValor(i) && matchesBairro(i) && matchesPag(i) && proprietarioCorresponde(proprietarios[i.id], proprietarioFiltro);
  const disponiveis = items.filter(i => stage(i) === "disponivel" && !isNaoPublicado(i) && passa(i));
  const naoPublicados = items.filter(i => isNaoPublicado(i) && stage(i) !== "vendido" && passa(i));
  const inativos    = items.filter(i => (stage(i) === "vendido" || (stage(i) === "inativo" && !isNaoPublicado(i))) && passa(i));
  const emProposta  = items.filter(i => stage(i) === "proposta"   && passa(i));
  const emFechamento = items.filter(i => stage(i) === "fechamento" && passa(i));
  const vendidos    = items.filter(i => stage(i) === "vendido"    && passa(i));

  const algumFiltro =
    anoFiltro !== "all" || mesFiltro !== "all" || captadorFiltro !== "all" ||
    faixaValor !== "all" || bairroFiltro !== "" || proprietarioFiltro.trim() !== "" || pagFiltro.length > 0;
  const limparFiltros = () => {
    setAnoFiltro("all"); setMesFiltro("all"); setCaptadorFiltro("all");
    setFaixaValor("all"); setBairroFiltro(""); setProprietarioFiltro(""); setPagFiltro([]); setAnosMinFiltro(null);
  };

  // ---------- Ações ----------
  const aceitarProposta = async (imovel: Imovel, proposta: Proposta) => {
    if (!confirm(`Aceitar a proposta de ${leads[proposta.lead_id]?.nome || "este lead"} por ${fmt(proposta.valor)}? As demais propostas deste imóvel serão recusadas.`)) return;
    await supabase.from("propostas").update({ status: "Aceita" }).eq("id", proposta.id);
    const outras = (propostasByImovel[imovel.id] || []).filter(p => p.id !== proposta.id && isEmAnalise(p));
    if (outras.length) await supabase.from("propostas").update({ status: "Recusada" }).in("id", outras.map(p => p.id));
    toast.success("Proposta aceita — imóvel em fechamento");
    load();
  };

  const recusarProposta = async (proposta: Proposta) => {
    if (!confirm("Recusar esta proposta?")) return;
    await supabase.from("propostas").update({ status: "Recusada" }).eq("id", proposta.id);
    toast.success("Proposta recusada");
    load();
  };

  const cancelarFechamento = async (proposta: Proposta) => {
    if (!confirm("Voltar este imóvel para 'Em Proposta'?")) return;
    await supabase.from("propostas").update({ status: "Em análise" }).eq("id", proposta.id);
    toast.success("Fechamento cancelado");
    load();
  };

  const confirmarVenda = async (imovel: Imovel, proposta: Proposta) => {
    if (!confirm(`Confirmar venda de "${imovel.titulo}" para ${leads[proposta.lead_id]?.nome || "—"}?`)) return;
    await supabase.from("imoveis").update({ status: "Vendido" }).eq("id", imovel.id);
    await supabase.from("activity_log").insert({
      tipo: "venda",
      descricao: `Imóvel "${imovel.titulo}" vendido para ${leads[proposta.lead_id]?.nome || "—"} por ${fmt(proposta.valor)}`,
      metadata: { imovel_id: imovel.id, proposta_id: proposta.id, lead_id: proposta.lead_id },
    });
    toast.success("Venda confirmada 🎉");
    load();
  };

  const verDocumento = async (p: Proposta) => {
    if (!p.documento_url) { toast.error("Sem documento anexado"); return; }
    const { data, error } = await supabase.storage.from("propostas").createSignedUrl(p.documento_url, 60 * 60);
    if (error || !data?.signedUrl) { toast.error("Erro ao abrir o documento"); return; }
    window.open(data.signedUrl, "_blank");
  };

  // ---------- Cards ----------
  const togglePublicado = async (i: Imovel) => {
    const novo = !(i.publicado ?? true);
    setItems((prev) => prev.map((x) => (x.id === i.id ? { ...x, publicado: novo } : x)));
    const { error } = await supabase.from("imoveis").update({ publicado: novo } as any).eq("id", i.id);
    if (error) {
      setItems((prev) => prev.map((x) => (x.id === i.id ? { ...x, publicado: !novo } : x)));
      toast.error("Erro ao alterar publicação");
      return;
    }
    toast.success(novo ? "Imóvel publicado no site" : "Imóvel oculto do site");
  };

  const Header = ({ i, badge }: { i: Imovel; badge?: React.ReactNode }) => {
    const publicado = i.publicado ?? true;
    return (
      <div className="relative">
        {i.fotos?.[0] ? (
          <img src={imagemOtimizada(i.fotos[0], IMG_CARD)} alt={i.titulo} loading="lazy" decoding="async" className="w-full aspect-[3/2] object-cover bg-muted" />
        ) : (
          <div className="w-full aspect-[3/2] bg-muted flex items-center justify-center text-muted-foreground">
            <HomeIcon className="h-10 w-10 opacity-30" />
          </div>
        )}
        {badge}
        {canEdit ? (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); togglePublicado(i); }}
            title={publicado ? "Publicado no site — clique para ocultar" : "Não publicado — clique para publicar"}
            className={`absolute top-9 left-2 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition ${
              publicado
                ? "bg-emerald-500/90 text-white border-emerald-600 hover:bg-emerald-600"
                : "bg-zinc-700/90 text-white border-zinc-800 hover:bg-zinc-800"
            }`}
          >
            {publicado ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {publicado ? "Publicado" : "Não publicado"}
          </button>
        ) : (
          <span
            className={`absolute top-9 left-2 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
              publicado
                ? "bg-emerald-500/90 text-white border-emerald-600"
                : "bg-zinc-700/90 text-white border-zinc-800"
            }`}
          >
            {publicado ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {publicado ? "Publicado" : "Não publicado"}
          </span>
        )}
        {selMode && (
          <label
            className="absolute bottom-2 left-2 z-10 flex items-center gap-1.5 rounded-md border bg-background/90 px-2 py-1 text-[11px] font-medium cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox checked={selIds.includes(i.id)} onCheckedChange={() => toggleSel(i.id)} />
            {selIds.includes(i.id) ? `Selecionado ${selIds.indexOf(i.id) + 1}º` : "Selecionar"}
          </label>
        )}
        <div className="absolute top-2 right-2 flex gap-1">
          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => setViewing(i)} title="Ver detalhes">
            <Info className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => setSharing(i)} title="Gerar link temporário para o cliente">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-8 w-8"
            disabled={pdfId === i.id}
            onClick={() => baixarPdf(i)}
            title="PDF de apresentação"
          >
            <FileDown className="h-4 w-4" />
          </Button>


          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => setHistFor(i)} title="Histórico do imóvel">
            <History className="h-4 w-4" />
          </Button>
          {canEdit && (
            <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => setEditing(i)} title="Editar imóvel">
              <Pencil className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    );
  };


  const Title = ({ i }: { i: Imovel }) => (
    <div>
      <h3 className="font-semibold text-sm leading-tight truncate">{i.titulo}</h3>
      <div className="text-[11px] text-muted-foreground">{i.cidade}{i.estado && ` · ${i.estado}`} {i.codigo && `· ${i.codigo}`}</div>
    </div>
  );

  const renderDisponivel = (i: Imovel) => (
    <Card key={i.id} className="overflow-hidden">
      <Header i={i} badge={<Badge className="absolute top-2 left-2 text-[10px]" variant="outline">{i.status}</Badge>} />
      <div className="p-4 space-y-2">
        <Title i={i} />
        <div className="text-[11px] text-muted-foreground space-y-0.5">
          <div>Corretor: <span className="text-foreground">{profiles[i.corretor_id] || "—"}</span></div>
          <ProprietarioContato proprietario={proprietarios[i.id]} vinculado={Boolean(i.proprietario_id)} />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2 pt-1">
          <Badge variant="secondary" className="text-[10px]">{i.finalidade} · {i.tipo}</Badge>
          <PrecoImovel imovel={i} />
        </div>
        <Button size="sm" className="w-full mt-2" onClick={() => setPropostaFor(i)}>
          <Handshake className="h-3.5 w-3.5 mr-1.5" /> Iniciar proposta
        </Button>
      </div>
    </Card>
  );

  const renderForaDePublicacao = (i: Imovel, naoPublicado = false) => (
    <Card key={i.id} className="overflow-hidden opacity-90">
      <Header i={i} badge={
        <Badge className="absolute top-2 left-2 bg-zinc-700/90 text-white border-0 text-[10px]">
          {naoPublicado ? "Não publicado" : isVendido(i) ? "Vendido" : i.status}
        </Badge>
      } />
      <div className="p-4 space-y-2">
        <Title i={i} />
        <div className="text-[11px] text-muted-foreground space-y-0.5">
          <div>Corretor: <span className="text-foreground">{profiles[i.corretor_id] || "—"}</span></div>
          <ProprietarioContato proprietario={proprietarios[i.id]} vinculado={Boolean(i.proprietario_id)} />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2 pt-1">
          <Badge variant="secondary" className="text-[10px]">{i.finalidade} · {i.tipo}</Badge>
          <PrecoImovel imovel={i} />
        </div>
        {!naoPublicado && !isVendido(i) && (
          <p className="text-[11px] text-muted-foreground">
            Para reativar, edite o imóvel e troque o status para "Disponível".
          </p>
        )}
      </div>
    </Card>
  );

  const renderEmProposta = (i: Imovel) => {
    const ps = (propostasByImovel[i.id] || []).filter(isEmAnalise);
    return (
      <Card key={i.id} className="overflow-hidden">
        <Header i={i} badge={
          <Badge className="absolute top-2 left-2 bg-amber-500/90 text-white border-0 text-[10px]">
            <FileText className="h-3 w-3 mr-1" /> {ps.length} proposta{ps.length > 1 ? "s" : ""}
          </Badge>
        } />
        <div className="p-4 space-y-2">
          <Title i={i} />
          <div className="space-y-2 max-h-56 overflow-auto">
            {ps.map(p => {
              const lead = leads[p.lead_id];
              return (
                <div key={p.id} className="rounded-md border bg-muted/30 p-2 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-foreground truncate">{lead?.nome || "Lead —"}</div>
                    <span className="font-semibold text-primary">{fmt(p.valor)}</span>
                  </div>
                  {lead?.telefone && <div className="text-muted-foreground">{lead.telefone}</div>}
                  {p.condicoes && <div className="text-muted-foreground italic">{p.condicoes}</div>}
                  {p.documento_url && (
                    <button onClick={() => verDocumento(p)} className="flex items-center gap-1 text-primary hover:underline">
                      <FileDown className="h-3 w-3" /> Ver PDF assinado
                    </button>
                  )}
                  <div className="flex gap-1.5 pt-1">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => recusarProposta(p)}>
                      <XCircle className="h-3 w-3 mr-1" /> Recusar
                    </Button>
                    <Button size="sm" className="h-7 px-2 text-[11px] flex-1" onClick={() => aceitarProposta(i, p)}>
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Aceitar
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          <Button size="sm" variant="outline" className="w-full" onClick={() => setPropostaFor(i)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Nova proposta
          </Button>
        </div>
      </Card>
    );
  };

  const renderEmFechamento = (i: Imovel) => {
    const aceita = (propostasByImovel[i.id] || []).find(isAceita);
    const lead = aceita ? leads[aceita.lead_id] : null;
    return (
      <Card key={i.id} className="overflow-hidden border-amber-500/40">
        <Header i={i} badge={
          <Badge className="absolute top-2 left-2 bg-amber-600 text-white border-0 text-[10px]">
            <FileSignature className="h-3 w-3 mr-1" /> Em fechamento
          </Badge>
        } />
        <div className="p-4 space-y-2">
          <Title i={i} />
          <div className="rounded-md border bg-amber-500/5 p-2 space-y-1 text-[11px]">
            <div className="text-muted-foreground">Comprador</div>
            <div className="font-medium text-foreground">{lead?.nome || "—"}</div>
            {lead?.telefone && <div className="text-muted-foreground">{lead.telefone}</div>}
            <div className="flex items-center justify-between pt-1">
              <span className="text-muted-foreground">Valor acordado</span>
              <span className="font-semibold text-primary">{fmt(aceita?.valor)}</span>
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground">Corretor: <span className="text-foreground">{profiles[aceita?.corretor_id || i.corretor_id] || "—"}</span></div>
          {aceita?.documento_url && (
            <Button size="sm" variant="outline" className="w-full" onClick={() => verDocumento(aceita)}>
              <FileDown className="h-3.5 w-3.5 mr-1.5" /> Ver PDF assinado
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button size="sm" variant="outline" asChild>
              <Link to="/crm/contratos"><FileSignature className="h-3.5 w-3.5 mr-1.5" /> Contrato</Link>
            </Button>
            <Button size="sm" variant="outline" onClick={() => aceita && cancelarFechamento(aceita)}>
              <Undo2 className="h-3.5 w-3.5 mr-1.5" /> Cancelar
            </Button>
          </div>
          <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={() => aceita && confirmarVenda(i, aceita)}>
            <Trophy className="h-3.5 w-3.5 mr-1.5" /> Confirmar venda
          </Button>
        </div>
      </Card>
    );
  };

  const renderVendido = (i: Imovel) => {
    const ps = propostasByImovel[i.id] || [];
    const aceita = ps.find(isAceita) || ps[0];
    const lead = aceita ? leads[aceita.lead_id] : null;
    return (
      <Card key={i.id} className="overflow-hidden border-emerald-500/40">
        <Header i={i} badge={
          <Badge className="absolute top-2 left-2 bg-emerald-600 text-white border-0 text-[10px]">
            <Trophy className="h-3 w-3 mr-1" /> Vendido
          </Badge>
        } />
        <div className="p-4 space-y-2">
          <Title i={i} />
          <div className="rounded-md border bg-emerald-500/5 p-2 space-y-1 text-[11px]">
            <div className="text-muted-foreground">Comprador</div>
            <div className="font-medium text-foreground">{lead?.nome || "—"}</div>
            {lead?.telefone && <div className="text-muted-foreground">{lead.telefone}</div>}
            <div className="flex items-center justify-between pt-1">
              <span className="text-muted-foreground">Valor de venda</span>
              <span className="font-semibold text-emerald-600">{fmt(aceita?.valor ?? i.valor)}</span>
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground">Corretor: <span className="text-foreground">{profiles[aceita?.corretor_id || i.corretor_id] || "—"}</span></div>
          {aceita?.documento_url && (
            <Button size="sm" variant="outline" className="w-full" onClick={() => verDocumento(aceita)}>
              <FileDown className="h-3.5 w-3.5 mr-1.5" /> Ver PDF assinado
            </Button>
          )}
        </div>
      </Card>
    );
  };

  const emptyState = (msg: string) => (
    <Card className="p-10 text-center text-muted-foreground col-span-full">{msg}</Card>
  );

  const counts = { d: disponiveis.length, n: naoPublicados.length, i: inativos.length, p: emProposta.length, f: emFechamento.length, v: vendidos.length };
  const canSeeVendidos = isAdmin || isGestor;

  useEffect(() => {
    if (tab === "vendidos" && !canSeeVendidos) setTab("disponiveis");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, canSeeVendidos]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold flex items-center gap-2"><HomeIcon className="h-6 w-6 sm:h-7 sm:w-7 text-primary" /> Imóveis</h1>
            <p className="text-muted-foreground mt-1 text-sm">{counts.d} disponíveis · {counts.n} não publicados · {counts.i} inativos · {counts.p} em proposta · {counts.f} em fechamento{canSeeVendidos ? ` · ${counts.v} vendidos` : ""}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant={selMode ? "secondary" : "outline"}
              className="w-full sm:w-auto"
              onClick={() => { setSelMode((v) => !v); setSelIds([]); }}
            >
              <ListChecks className="h-4 w-4 mr-1" /> {selMode ? "Cancelar seleção" : "Criar seleção"}
            </Button>
            {canCreate && (
              <Button onClick={() => setOpenNew(true)} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-1" /> Cadastrar imóvel
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar…" className="pl-8 w-full" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={anoFiltro} onValueChange={setAnoFiltro}>
            <SelectTrigger className="w-full sm:w-32"><SelectValue placeholder="Ano" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Ano</SelectItem>
              {anosDisponiveis.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={mesFiltro} onValueChange={setMesFiltro}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Mês" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Mês</SelectItem>
              {["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((m, idx) => (
                <SelectItem key={idx} value={String(idx + 1)}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={captadorFiltro} onValueChange={setCaptadorFiltro}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Captador" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Captador</SelectItem>
              {captadoresDisponiveis.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={faixaValor} onValueChange={setFaixaValor}>
            <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Faixa de valor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Valor</SelectItem>
              <SelectItem value="0-500000">Até R$ 500 mil</SelectItem>
              <SelectItem value="500000-1000000">R$ 500 mil – R$ 1 milhão</SelectItem>
              <SelectItem value="1000000-2000000">R$ 1 mi – R$ 2 mi</SelectItem>
              <SelectItem value="2000000-5000000">R$ 2 mi – R$ 5 mi</SelectItem>
              <SelectItem value="5000000-10000000">R$ 5 mi – R$ 10 mi</SelectItem>
              <SelectItem value="10000000-20000000">R$ 10 mi – R$ 20 mi</SelectItem>
              <SelectItem value="20000000+">Acima de R$ 20 mi</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="Bairro ou condomínio"
            className="w-full sm:w-56"
            value={bairroFiltro}
            onChange={(e) => setBairroFiltro(e.target.value)}
          />
          <Input
            placeholder="Proprietário (nome ou telefone)"
            aria-label="Filtrar por proprietário"
            className="w-full sm:w-64"
            value={proprietarioFiltro}
            onChange={(e) => setProprietarioFiltro(e.target.value)}
          />
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full sm:w-56 justify-start font-normal">
                {pagFiltro.length === 0 ? "Condição de pagamento" : `Pagamento: ${pagFiltro.length} selecionada${pagFiltro.length > 1 ? "s" : ""}`}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-60 space-y-2" align="start">
              {FORMAS_PAGAMENTO.map((f) => (
                <label key={f.value} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={pagFiltro.includes(f.value)}
                    onCheckedChange={() => setPagFiltro((p) => p.includes(f.value) ? p.filter((x) => x !== f.value) : [...p, f.value])}
                  />
                  <span>{f.label}</span>
                </label>
              ))}
              {pagFiltro.includes("anual") && (
                <div className="border-t pt-2 space-y-1">
                  <div className="text-xs text-muted-foreground">Prazo mínimo desejado pelo cliente (anos)</div>
                  <Input type="number" min={1} max={30} placeholder="Ex.: 4" value={anosMinFiltro ?? ""}
                    onChange={(e) => { const n = parseInt(e.target.value, 10); setAnosMinFiltro(Number.isFinite(n) ? n : null); }} />
                </div>
              )}
            </PopoverContent>
          </Popover>
          {algumFiltro && (
            <Button variant="ghost" size="sm" onClick={limparFiltros}>Limpar filtros</Button>
          )}
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto whitespace-nowrap">
          <TabsTrigger value="disponiveis">Disponíveis <Badge variant="secondary" className="ml-2 text-[10px]">{counts.d}</Badge></TabsTrigger>
          <TabsTrigger value="nao-publicados">Não publicados <Badge variant="secondary" className="ml-2 text-[10px]">{counts.n}</Badge></TabsTrigger>
          <TabsTrigger value="inativos">Inativos <Badge variant="secondary" className="ml-2 text-[10px]">{counts.i}</Badge></TabsTrigger>
          <TabsTrigger value="proposta">Em Proposta <Badge variant="secondary" className="ml-2 text-[10px]">{counts.p}</Badge></TabsTrigger>
          <TabsTrigger value="fechamento">Em Fechamento <Badge variant="secondary" className="ml-2 text-[10px]">{counts.f}</Badge></TabsTrigger>
          {canSeeVendidos && (
            <TabsTrigger value="vendidos">Vendidos <Badge variant="secondary" className="ml-2 text-[10px]">{counts.v}</Badge></TabsTrigger>
          )}
          <TabsTrigger value="oportunidades">Oportunidades de Negócio</TabsTrigger>
          <TabsTrigger value="captacao">Captação</TabsTrigger>
          <TabsTrigger value="parceiros">Parceiros</TabsTrigger>
          <TabsTrigger value="links">Links temporários</TabsTrigger>

        </TabsList>


        <TabsContent value="disponiveis" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {disponiveis.map(renderDisponivel)}
            {disponiveis.length === 0 && emptyState("Nenhum imóvel disponível. Clique em Cadastrar imóvel para começar.")}
          </div>
        </TabsContent>

        <TabsContent value="nao-publicados" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {naoPublicados.map((i) => renderForaDePublicacao(i, true))}
            {naoPublicados.length === 0 && emptyState("Nenhum imóvel não publicado.")}
          </div>
        </TabsContent>

        <TabsContent value="inativos" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {inativos.map((i) => renderForaDePublicacao(i))}
            {inativos.length === 0 && emptyState("Nenhum imóvel inativo.")}
          </div>
        </TabsContent>

        <TabsContent value="proposta" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {emProposta.map(renderEmProposta)}
            {emProposta.length === 0 && emptyState("Nenhuma proposta em aberto. Inicie uma proposta a partir de um imóvel disponível.")}
          </div>
        </TabsContent>

        <TabsContent value="fechamento" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {emFechamento.map(renderEmFechamento)}
            {emFechamento.length === 0 && emptyState("Nenhum imóvel em fechamento. Aceite uma proposta para chegar até aqui.")}
          </div>
        </TabsContent>

        {canSeeVendidos && (
          <TabsContent value="vendidos" className="mt-4">
            <VendidosTab />
          </TabsContent>
        )}

        <TabsContent value="oportunidades" className="mt-4">
          <Card className="p-8 text-center space-y-3">
            <Handshake className="h-10 w-10 mx-auto text-primary" />
            <h3 className="font-semibold">Oportunidades de Negócio mudou de lugar</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              O funil de oportunidades agora é um módulo próprio do CRM, integrado às Contas (Carteira e Marketing),
              com diagnóstico, visitas, propostas e fechamento.
            </p>
            <Button asChild>
              <Link to="/crm/oportunidades">Abrir Oportunidades de Negócio</Link>
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="captacao" className="mt-4">
          <CaptacaoTab />
        </TabsContent>

        <TabsContent value="parceiros" className="mt-4">
          <ParceirosTab />
        </TabsContent>

        <TabsContent value="links" className="mt-4">
          <LinksCompartilhadosTab />
        </TabsContent>
      </Tabs>



      {selMode && (
        <SelecaoImoveisAcoes
          quantidade={selIds.length}
          maximo={MAX_SELECAO}
          onLimpar={() => setSelIds([])}
          onSair={() => { setSelMode(false); setSelIds([]); }}
          onCriar={() => setSharingSelecao(true)}
        />
      )}

      <CompartilharImovelDialog
        open={sharingSelecao}
        onOpenChange={(v) => { if (!v) setSharingSelecao(false); }}
        imoveis={selIds
          .map((id) => items.find((x) => x.id === id))
          .filter(Boolean)
          .map((i: any) => ({ id: i.id, titulo: i.titulo, codigo: i.codigo }))}
        onCreated={() => { setSelMode(false); setSelIds([]); }}
      />

      <CompartilharImovelDialog
        open={!!sharing}
        onOpenChange={(v) => { if (!v) setSharing(null); }}
        imoveis={sharing ? [{ id: sharing.id, titulo: sharing.titulo, codigo: sharing.codigo }] : []}
      />


      <NovoImovelDialog open={openNew} onOpenChange={setOpenNew} onCreated={load} />
      <EditarImovelDialog
        open={!!editing}
        onOpenChange={(v) => { if (!v) setEditing(null); }}
        imovel={editing}
        onSaved={load}
      />
      <NovaPropostaDialog
        open={!!propostaFor}
        onOpenChange={(v) => { if (!v) setPropostaFor(null); }}
        imovel={propostaFor}
        onCreated={load}
      />
      <ImovelHistoricoDrawer
        open={!!histFor}
        onOpenChange={(v) => { if (!v) setHistFor(null); }}
        imovel={histFor}
      />
      <DetalhesImovelDialog
        open={!!viewing}
        onOpenChange={(v) => { if (!v) setViewing(null); }}
        imovel={viewing}
        corretorNome={viewing ? profiles[viewing.corretor_id] : undefined}
        proprietario={viewing ? proprietarios[viewing.id] : undefined}
      />
    </div>
  );
}
