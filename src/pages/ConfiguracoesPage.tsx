import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ShieldAlert, Settings, Building2, MessageCircle, Bell, Database, ExternalLink,
  Loader2, Send, Copy,
  Webhook, Bot, Globe, Check, ShieldCheck, History, Trash2, HardDrive, Image as ImageIcon,
  UserCircle, Facebook,
} from "lucide-react";
import SiteSettingsTab from "@/components/configuracoes/SiteSettingsTab";
import MetaLeadAdsTab from "@/components/configuracoes/MetaLeadAdsTab";
import { fetchAiAssistant, saveAiAssistant } from "@/lib/siteSettings";
import GoogleCalendarConnect from "@/components/configuracoes/GoogleCalendarConnect";
import CarteiraConfigCard from "@/components/carteira/CarteiraConfigCard";
import SharedCalendarCard from "@/components/configuracoes/SharedCalendarCard";
import RodizioWhatsappTab from "@/components/configuracoes/RodizioWhatsappTab";
import { Link } from "@/lib/router-compat";
import { toast } from "sonner";

const STORAGE_KEY = "hr-system-settings";

type SystemSettings = {
  empresa_nome: string;
  empresa_email: string;
  empresa_telefone: string;
  empresa_cnpj: string;
  empresa_endereco: string;
  whatsapp_instancia: string;
  whatsapp_webhook_ativo: boolean;
  notif_novo_lead: boolean;
  notif_nova_mensagem: boolean;
  notif_tarefa_atrasada: boolean;
  fuso_horario: string;
  moeda: string;
};

const DEFAULTS: SystemSettings = {
  empresa_nome: "HR Imóveis",
  empresa_email: "",
  empresa_telefone: "",
  empresa_cnpj: "",
  empresa_endereco: "",
  whatsapp_instancia: "",
  whatsapp_webhook_ativo: true,
  notif_novo_lead: true,
  notif_nova_mensagem: true,
  notif_tarefa_atrasada: true,
  fuso_horario: "America/Sao_Paulo",
  moeda: "BRL",
};

export default function ConfiguracoesPage() {
  const { isAdmin, profile, user } = useAuth();
  const [s, setS] = useState<SystemSettings>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<{ leads: number; contatos: number; conversas: number; usuarios: number } | null>(null);
  const [sofiaEnabled, setSofiaEnabled] = useState<boolean | null>(null);
  const [sofiaBusy, setSofiaBusy] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    fetchAiAssistant().then((v) => setSofiaEnabled(v.whatsapp_enabled)).catch(() => setSofiaEnabled(true));
  }, [isAdmin]);

  const toggleSofia = async (checked: boolean) => {
    setSofiaBusy(true);
    const prev = sofiaEnabled;
    setSofiaEnabled(checked);
    try {
      await saveAiAssistant({ whatsapp_enabled: checked });
      toast.success(checked ? "Sofia ativada para o WhatsApp" : "Sofia desativada — atendimento 100% humano");
    } catch (e: any) {
      setSofiaEnabled(prev);
      toast.error(e?.message || "Erro ao salvar");
    } finally {
      setSofiaBusy(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setS({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {}
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const [l, c, w, u] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }),
        supabase.from("contatos").select("id", { count: "exact", head: true }),
        supabase.from("whatsapp_conversations").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);
      setStats({
        leads: l.count ?? 0,
        contatos: c.count ?? 0,
        conversas: w.count ?? 0,
        usuarios: u.count ?? 0,
      });
    })();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="p-8">
        <Card className="max-w-lg mx-auto">
          <CardHeader className="text-center">
            <ShieldAlert className="h-10 w-10 mx-auto text-destructive" />
            <CardTitle>Acesso restrito</CardTitle>
            <CardDescription>Apenas administradores podem acessar as configurações do sistema.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  function save() {
    setBusy(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      toast.success("Configurações salvas");
    } catch {
      toast.error("Falha ao salvar");
    } finally {
      setBusy(false);
    }
  }

  const projectUrl = import.meta.env["VITE_SUPABASE_URL"] || "https://pbqiwdwwabvjmybbatdv.supabase.co";
  const webhookUrl = `${projectUrl}/functions/v1/whatsapp-webhook?secret=SEU_TOKEN`;

  return (
    <div className="p-6 space-y-4 max-w-5xl">
      <div className="flex items-center gap-3">
        <Settings className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Configurações do Sistema</h1>
          <p className="text-sm text-muted-foreground">Preferências globais — acesso administrativo</p>
        </div>
      </div>

      {/* Backup & Recuperação */}
      <BackupRecuperacao />

      {/* Webhook de captação */}
      <WebhookCaptacao />

      {/* WhatsApp (Evolution / Z-API) */}
      <WhatsAppEvolutionInfo webhookUrl={webhookUrl} />

      {/* Teste de envio do WhatsApp */}
      <WhatsAppTestSend />

      {/* IA conversacional */}
      <IAConversacional />

      {/* Landing de captura */}
      <LandingCaptura />

      {/* Configurações avançadas em abas */}
      <Tabs defaultValue="empresa" className="pt-4">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="empresa"><Building2 className="h-4 w-4 mr-1" />Empresa</TabsTrigger>
          <TabsTrigger value="site"><ImageIcon className="h-4 w-4 mr-1" />Site</TabsTrigger>
          <TabsTrigger value="meta-ads"><Facebook className="h-4 w-4 mr-1" />Meta Lead Ads</TabsTrigger>
          <TabsTrigger value="rodizio"><MessageCircle className="h-4 w-4 mr-1" />Rodízio WhatsApp</TabsTrigger>
          <TabsTrigger value="minha-conta"><UserCircle className="h-4 w-4 mr-1" />Minha conta</TabsTrigger>
          <TabsTrigger value="notificacoes"><Bell className="h-4 w-4 mr-1" />Notificações</TabsTrigger>
          <TabsTrigger value="sistema"><Database className="h-4 w-4 mr-1" />Sistema</TabsTrigger>
        </TabsList>

        <TabsContent value="site">
          <SiteSettingsTab />
        </TabsContent>

        <TabsContent value="rodizio">
          <RodizioWhatsappTab />
        </TabsContent>

        <TabsContent value="meta-ads">
          <MetaLeadAdsTab />
        </TabsContent>

        <TabsContent value="minha-conta" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><UserCircle className="h-5 w-5" /> Minha conta</CardTitle>
              <CardDescription>
                Preferências pessoais e integrações individuais.{" "}
                <Link to="/crm/minha-conta" className="text-primary underline">Abrir página completa</Link>
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p><strong>Nome:</strong> {profile?.nome || "—"}</p>
              <p><strong>E-mail:</strong> {user?.email}</p>
            </CardContent>
          </Card>
          <GoogleCalendarConnect />
          {isAdmin && <SharedCalendarCard />}
        </TabsContent>


        <TabsContent value="empresa">
          <Card>
            <CardHeader>
              <CardTitle>Dados da empresa</CardTitle>
              <CardDescription>Aparecem em propostas, emails e relatórios</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Nome da empresa</Label>
                  <Input value={s.empresa_nome} onChange={(e) => setS({ ...s, empresa_nome: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>CNPJ</Label>
                  <Input value={s.empresa_cnpj} onChange={(e) => setS({ ...s, empresa_cnpj: e.target.value })} placeholder="00.000.000/0000-00" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input type="email" value={s.empresa_email} onChange={(e) => setS({ ...s, empresa_email: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Telefone</Label>
                  <Input value={s.empresa_telefone} onChange={(e) => setS({ ...s, empresa_telefone: e.target.value })} />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>Endereço</Label>
                  <Input value={s.empresa_endereco} onChange={(e) => setS({ ...s, empresa_endereco: e.target.value })} />
                </div>
              </div>
              <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notificacoes">
          <Card>
            <CardHeader>
              <CardTitle>Preferências de notificação</CardTitle>
              <CardDescription>Eventos que disparam alertas para a equipe</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { key: "notif_novo_lead", label: "Novo lead recebido", desc: "Quando um lead chega via formulário ou integração" },
                { key: "notif_nova_mensagem", label: "Nova mensagem WhatsApp", desc: "Quando o cliente responde uma conversa" },
                { key: "notif_tarefa_atrasada", label: "Tarefa atrasada", desc: "Quando uma tarefa passa do prazo" },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <Label>{item.label}</Label>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={(s as any)[item.key]}
                    onCheckedChange={(v) => setS({ ...s, [item.key]: v } as SystemSettings)}
                  />
                </div>
              ))}
              <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sistema">
          <div className="space-y-4">
            <CarteiraConfigCard />
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-primary" />
                  Assistente virtual Sofia
                  {sofiaEnabled === false && <Badge variant="destructive">Pausada</Badge>}
                </CardTitle>
                <CardDescription>
                  Controle global do atendimento por IA no WhatsApp. Quando desativada, a Sofia não responde nenhuma conversa, mesmo as que estiverem com IA ligada individualmente.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Sofia ativa no WhatsApp</Label>
                  <p className="text-xs text-muted-foreground">
                    {sofiaEnabled === false
                      ? "Todas as conversas estão sendo atendidas apenas por humanos."
                      : "Sofia responde automaticamente as conversas com IA habilitada."}
                  </p>
                </div>
                <Switch
                  checked={sofiaEnabled ?? true}
                  onCheckedChange={toggleSofia}
                  disabled={sofiaEnabled === null || sofiaBusy}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Localização</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Fuso horário</Label>
                    <Input value={s.fuso_horario} onChange={(e) => setS({ ...s, fuso_horario: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Moeda</Label>
                    <Input value={s.moeda} onChange={(e) => setS({ ...s, moeda: e.target.value })} />
                  </div>
                </div>
                <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Estatísticas do banco</CardTitle>
                <CardDescription>Volume atual de dados no sistema</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {stats ? (
                  <>
                    <Stat label="Usuários" value={stats.usuarios} />
                    <Stat label="Leads" value={stats.leads} />
                    <Stat label="Contatos" value={stats.contatos} />
                    <Stat label="Conversas" value={stats.conversas} />
                  </>
                ) : (
                  <div className="col-span-4 flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Backend</CardTitle>
                <CardDescription>Acesso à infraestrutura Lovable Cloud</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-sm">Logs de funções, secrets, banco de dados e auth</p>
                  <Badge variant="secondary" className="mt-1">Apenas administradores</Badge>
                </div>
                <Button variant="outline" asChild>
                  <a href="#" onClick={(e) => { e.preventDefault(); toast.info("Acesse via menu Cloud no Lovable"); }}>
                    Abrir <ExternalLink className="h-3.5 w-3.5 ml-1" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold mt-1">{value.toLocaleString("pt-BR")}</p>
    </div>
  );
}

// =================== WhatsApp — Teste de envio ===================
// O QR Code, status e gerenciamento da instância são feitos diretamente
// no painel da Evolution API. O CRM apenas envia/recebe mensagens.

function WhatsAppTestSend() {
  const [testPhone, setTestPhone] = useState("");
  const [testMsg, setTestMsg] = useState("Olá! Esta é uma mensagem de teste do CRM HR Imóveis.");
  const [sending, setSending] = useState(false);

  async function sendTest() {
    if (!testPhone.trim() || !testMsg.trim()) {
      toast.error("Preencha telefone e mensagem");
      return;
    }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("whatsapp-send", {
        body: { phone: testPhone.replace(/\D/g, ""), content: testMsg },
      });
      if (error) throw new Error(error.message);
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("Mensagem de teste enviada");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Send className="h-5 w-5" /> Testar envio de WhatsApp</CardTitle>
        <CardDescription>
          Envie uma mensagem para confirmar que a conexão Evolution está funcionando.
          O QR Code e o status da instância são gerenciados no <strong>painel da Evolution API</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label>Telefone (com DDD)</Label>
            <Input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="11987654321" />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Mensagem</Label>
            <Textarea value={testMsg} onChange={(e) => setTestMsg(e.target.value)} rows={2} />
          </div>
        </div>
        <Button onClick={sendTest} disabled={sending}>
          {sending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
          Enviar teste
        </Button>
      </CardContent>
    </Card>
  );
}


// =================== Backup & Recuperação ===================

function BackupRecuperacao() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" /> Backup & Recuperação de dados
        </CardTitle>
        <CardDescription>Onde recuperar registros caso algo seja apagado por engano.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-lg border p-3 space-y-1">
            <p className="font-medium flex items-center gap-2"><Trash2 className="h-4 w-4" /> Lixeira (até 30 dias)</p>
            <p className="text-xs text-muted-foreground">
              Leads, contas, documentos, reuniões e interações apagados ficam aqui.
              Restauração com 1 clique.
            </p>
            <Link to="/crm/lixeira" className="text-xs text-primary hover:underline">Abrir Lixeira →</Link>
          </div>
          <div className="rounded-lg border p-3 space-y-1">
            <p className="font-medium flex items-center gap-2"><History className="h-4 w-4" /> Auditoria (histórico completo)</p>
            <p className="text-xs text-muted-foreground">
              Veja quem criou, alterou ou apagou cada registro, com valores antes/depois.
            </p>
            <Link to="/crm/auditoria" className="text-xs text-primary hover:underline">Abrir Auditoria →</Link>
          </div>
        </div>
        <div className="rounded-lg border p-3 space-y-1">
          <p className="font-medium flex items-center gap-2"><HardDrive className="h-4 w-4" /> Backup automático do banco</p>
          <p className="text-xs text-muted-foreground">
            O Lovable Cloud faz snapshots diários automáticos do banco inteiro. Para restaurar tudo
            em caso de desastre, acesse <strong>Connectors → Lovable Cloud → Backups</strong> no painel
            do projeto.
          </p>
        </div>
        <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          <strong>Dica:</strong> exclusão definitiva é restrita a administradores. Corretores não conseguem
          apagar registros de outros corretores nem ver dados que não estão atribuídos a eles.
        </div>
      </CardContent>
    </Card>
  );
}

// =================== Webhook captação de leads ===================

function WebhookCaptacao() {
  const projectUrl = import.meta.env["VITE_SUPABASE_URL"] || "https://pbqiwdwwabvjmybbatdv.supabase.co";
  const webhookLead = `${projectUrl}/functions/v1/lead-webhook`;
  const [copied, setCopied] = useState(false);
  const jsonExample = `{ "full_name": "...", "phone": "...", "email": "...", "source": "meta_ads", "interest": "compra", "region": "MT", "notes": "..." }`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Webhook className="h-5 w-5" /> Webhook de captação de leads
        </CardTitle>
        <CardDescription>
          Configure este endpoint no Meta Lead Ads, Google Ads ou em formulários externos.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg bg-muted p-3 flex items-center gap-2">
          <code className="text-xs flex-1 break-all font-mono">{webhookLead}</code>
          <Button size="sm" variant="ghost" onClick={() => {
            navigator.clipboard.writeText(webhookLead);
            setCopied(true); toast.success("URL copiada");
            setTimeout(() => setCopied(false), 2000);
          }}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Envie um <strong>POST</strong> com JSON: <code className="font-mono">{jsonExample}</code>
        </p>
      </CardContent>
    </Card>
  );
}

// =================== WhatsApp (Evolution / Z-API) info ===================

function WhatsAppEvolutionInfo({ webhookUrl }: { webhookUrl: string }) {
  const [copied, setCopied] = useState(false);
  const [configuring, setConfiguring] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const handleAutoConfigure = async () => {
    setConfiguring(true);
    setLastResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("whatsapp-configure-webhook", {});
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setLastResult(data);
      const state = data?.connectionState?.instance?.state || data?.connectionState?.state;
      toast.success("Webhook configurado na Evolution API!", {
        description: state ? `Status da instância: ${state}` : "Mensagens recebidas devem começar a aparecer.",
      });
    } catch (err: any) {
      const msg = err?.message || "Falha ao configurar webhook";
      setLastResult({ error: msg });
      toast.error("Erro ao configurar webhook", { description: msg });
    } finally {
      setConfiguring(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" /> WhatsApp (Evolution API / Z-API)
        </CardTitle>
        <CardDescription>
          Para conectar o WhatsApp, você precisa fornecer credenciais da sua instância Evolution ou Z-API.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">URL do webhook (configure na Evolution/Z-API):</Label>
          <div className="rounded-lg bg-muted p-3 flex items-center gap-2">
            <code className="text-xs flex-1 break-all font-mono">{webhookUrl}</code>
            <Button size="sm" variant="ghost" onClick={() => {
              navigator.clipboard.writeText(webhookUrl);
              setCopied(true); toast.success("URL copiada");
              setTimeout(() => setCopied(false), 2000);
            }}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="rounded-lg border-l-4 border-primary bg-primary/5 p-3 space-y-2">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="text-xs space-y-1">
              <p className="font-medium">Configurar automaticamente</p>
              <p className="text-muted-foreground">
                Registra o webhook acima na sua Evolution API e ativa os eventos de mensagens.
              </p>
            </div>
            <Button size="sm" onClick={handleAutoConfigure} disabled={configuring}>
              {configuring ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Webhook className="h-4 w-4 mr-2" />}
              {configuring ? "Configurando..." : "Reconfigurar webhook"}
            </Button>
          </div>
          {lastResult && (
            <pre className="text-[10px] bg-background/60 rounded p-2 overflow-x-auto max-h-40">
{JSON.stringify(lastResult, null, 2)}
            </pre>
          )}
        </div>
        <div className="rounded-lg border-l-4 border-emerald-500 bg-emerald-500/5 p-3 text-xs space-y-1">
          <p className="font-medium">Configuração manual (caso prefira):</p>
          <ol className="list-decimal ml-5 space-y-0.5 text-muted-foreground">
            <li>Acesse o painel da sua Evolution API / Z-API.</li>
            <li>Cole a URL acima no campo de webhook de mensagens recebidas (<code className="font-mono">messages.upsert</code>).</li>
            <li>Substitua <code className="font-mono">SEU_TOKEN</code> pelo valor de <code className="font-mono">WHATSAPP_WEBHOOK_SECRET</code>.</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}

// =================== IA conversacional ===================

function IAConversacional() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5" /> IA conversacional
        </CardTitle>
        <CardDescription>Atende leads automaticamente no chat público e no WhatsApp</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p className="text-muted-foreground">
          A IA <strong>Helena</strong> atende leads no chat público (<code>/captura</code>) e no
          WhatsApp quando o toggle está ativo na conversa.
        </p>
        <div className="rounded-lg border p-3 space-y-1.5 text-xs">
          <p><strong>Modelos (cascata com fallback):</strong></p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="font-mono">google/gemini-2.5-pro</Badge>
            <Badge variant="secondary" className="font-mono">google/gemini-2.5-flash</Badge>
            <Badge variant="secondary" className="font-mono">openai/gpt-5-mini</Badge>
          </div>
          <p className="text-muted-foreground pt-1">
            Suporta <strong>transcrição de áudio</strong> (mensagens de voz no WhatsApp) e
            <strong> tool calling</strong> (a IA atualiza o lead e aciona o corretor sozinha).
          </p>
        </div>
        <p className="text-muted-foreground">
          Tudo via Lovable AI — sem necessidade de API key. Para ajustar o prompt, peça ao Lovable.
        </p>
      </CardContent>
    </Card>
  );
}

// =================== Landing de captura ===================

function LandingCaptura() {
  const landingUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/captura`;
  const [copied, setCopied] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" /> Landing de captura
        </CardTitle>
        <CardDescription>Compartilhe a URL pública nos seus anúncios:</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg bg-muted p-3 flex items-center gap-2">
          <code className="text-xs flex-1 break-all font-mono">{landingUrl}</code>
          <Button size="sm" variant="ghost" onClick={() => {
            navigator.clipboard.writeText(landingUrl);
            setCopied(true); toast.success("URL copiada");
            setTimeout(() => setCopied(false), 2000);
          }}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

