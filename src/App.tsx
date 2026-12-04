import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";

const RedirectImovel = () => {
  const { id } = useParams();
  return <Navigate to={`/imovel/${id}`} replace />;
};
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import StaffRoute from "@/components/StaffRoute";
import MarketingRoute from "@/components/MarketingRoute";
import LeadsRoute from "@/components/LeadsRoute";
import AppLayout from "@/components/AppLayout";
import ErrorBoundary from "@/components/ErrorBoundary";
import SiteLayout from "@/components/site/SiteLayout";
import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Dashboard from "@/pages/Dashboard";
import Leads from "@/pages/Leads";
import LeadDetail from "@/pages/LeadDetail";
import Accounts from "@/pages/Accounts";
import AccountDetail from "@/pages/AccountDetail";
import MinhaCarteira from "./pages/MinhaCarteira";
import CarteiraDistribuicao from "@/pages/CarteiraDistribuicao";
import Imoveis from "@/pages/Imoveis";
import Oportunidades from "@/pages/Oportunidades";
import WhatsApp from "@/pages/WhatsApp";
import Meetings from "@/pages/Meetings";
import Calls from "@/pages/Calls";
import Visits from "@/pages/Visits";
import Schedule from "@/pages/Schedule";
import Tasks from "@/pages/Tasks";
import Documents from "@/pages/Documents";
import Contratos from "@/pages/Contratos";
import DocumentDetail from "@/pages/DocumentDetail";
import Reports from "@/pages/Reports";
import Users from "@/pages/UsuariosAdminPage";
import ConfiguracoesPage from "@/pages/ConfiguracoesPage";
import MinhaContaPage from "@/pages/MinhaContaPage";
import Newsletter from "@/pages/Newsletter";
import MetaAdsMapping from "@/pages/MetaAdsMapping";
import NotFound from "@/pages/NotFound";
import AgendarPage from "@/pages/AgendarPage";
import AgendarErrorBoundary from "@/components/AgendarErrorBoundary";
import UnsubscribePage from "@/pages/UnsubscribePage";
import CapturaPage from "@/pages/CapturaPage";
import LinkImovelPublico from "@/pages/LinkImovelPublico";
// Site público (mantido)
import HomePage from "@/pages/site/HomePage";
import ImoveisPage from "@/pages/site/ImoveisPage";
import ImovelDetalhePage from "@/pages/site/ImovelDetalhePage";
import SobrePage from "@/pages/site/SobrePage";
import ContatoPage from "@/pages/site/ContatoPage";
import PaginaSecao from "@/pages/site/PaginaSecao";
import CategoriaImoveisPage from "@/pages/site/CategoriaImoveisPage";
import BuscaPage from "@/pages/site/BuscaPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/esqueci-senha" element={<ForgotPassword />} />
            <Route path="/redefinir-senha" element={<ResetPassword />} />
            <Route path="/agendar/:token" element={<AgendarErrorBoundary><AgendarPage /></AgendarErrorBoundary>} />
            <Route path="/unsubscribe" element={<UnsubscribePage />} />
            <Route path="/captura" element={<CapturaPage />} />
            <Route path="/l/:token" element={<LinkImovelPublico />} />

            {/* Site público na raiz */}
            <Route element={<SiteLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/casas" element={<CategoriaImoveisPage key="casas" categoria="casas" />} />
              <Route
                path="/gestao-inteligente"
                element={
                  <PaginaSecao
                    titulo="gestão inteligente"
                    subtitulo="A forma mais precisa de vender um imóvel de alto padrão"
                  />
                }
              />
              <Route path="/apartamentos" element={<CategoriaImoveisPage key="apartamentos" categoria="apartamentos" />} />
              <Route
                path="/oportunidades"
                element={<CategoriaImoveisPage key="oportunidades" categoria="oportunidades" />}
              />
              <Route path="/lotes" element={<CategoriaImoveisPage key="lotes" categoria="lotes" />} />
              <Route path="/lancamentos" element={<CategoriaImoveisPage key="lancamentos" categoria="lancamentos" />} />
              <Route path="/busca" element={<BuscaPage />} />
              <Route
                path="/venda-conosco"
                element={
                  <PaginaSecao
                    titulo="venda conosco"
                    subtitulo="Um imóvel de alto padrão não se vende pela quantidade de visitas, e sim pela qualidade de cada uma delas."
                    mensagemWhatsapp="Olá! Gostaria de vender meu imóvel com a HR Imóveis."
                  />
                }
              />

              {/* Páginas ainda no layout anterior */}
              <Route path="/imoveis" element={<ImoveisPage />} />
              <Route path="/imovel/:id" element={<ImovelDetalhePage />} />
              <Route path="/sobre" element={<SobrePage />} />
              <Route path="/contato" element={<ContatoPage />} />
            </Route>

            {/* Redirects das URLs antigas do site */}
            <Route path="/site" element={<Navigate to="/" replace />} />
            <Route path="/site/imoveis" element={<Navigate to="/imoveis" replace />} />
            <Route path="/site/imovel/:id" element={<RedirectImovel />} />
            <Route path="/site/sobre" element={<Navigate to="/sobre" replace />} />
            <Route path="/site/contato" element={<Navigate to="/contato" replace />} />

            {/* Landing interno (opcional) */}
            <Route path="/landing" element={<Landing />} />

            {/* CRM */}
            <Route
              path="/crm"
              element={
                <ProtectedRoute>
                  <ErrorBoundary>
                    <AppLayout />
                  </ErrorBoundary>
                </ProtectedRoute>
              }
            >
              <Route index element={<StaffRoute allowMarketing><Dashboard /></StaffRoute>} />
              <Route path="leads" element={<LeadsRoute><Leads /></LeadsRoute>} />
              <Route path="leads/:id" element={<LeadsRoute><LeadDetail /></LeadsRoute>} />
              <Route path="contas" element={<MarketingRoute menuKey="contas"><Accounts /></MarketingRoute>} />
              <Route path="contas/:id" element={<AccountDetail />} />
              <Route path="carteira" element={<StaffRoute><CarteiraDistribuicao /></StaffRoute>} />
              <Route path="minha-carteira" element={<MinhaCarteira />} />
              <Route path="imoveis" element={<Imoveis />} />
              <Route path="oportunidades" element={<MarketingRoute menuKey="oportunidades"><Oportunidades /></MarketingRoute>} />
              <Route path="whatsapp" element={<MarketingRoute menuKey="whatsapp"><WhatsApp /></MarketingRoute>} />
              <Route path="reunioes" element={<MarketingRoute menuKey="reunioes"><Meetings /></MarketingRoute>} />
              <Route path="ligacoes" element={<MarketingRoute menuKey="ligacoes"><Calls /></MarketingRoute>} />
              <Route path="visitas" element={<MarketingRoute menuKey="visitas"><Visits /></MarketingRoute>} />
              <Route path="agenda" element={<Schedule />} />
              <Route path="tarefas" element={<MarketingRoute menuKey="tarefas"><Tasks /></MarketingRoute>} />
              <Route path="documentos" element={<MarketingRoute menuKey="documentos"><Documents /></MarketingRoute>} />
              <Route path="documentos/:id" element={<MarketingRoute menuKey="documentos"><DocumentDetail /></MarketingRoute>} />
              <Route path="contratos" element={<MarketingRoute menuKey="contratos"><Contratos /></MarketingRoute>} />
              <Route path="relatorios" element={<StaffRoute><Reports /></StaffRoute>} />
              <Route path="usuarios" element={<StaffRoute><Users /></StaffRoute>} />
              <Route path="configuracoes" element={<StaffRoute><ConfiguracoesPage /></StaffRoute>} />
              <Route path="minha-conta" element={<MinhaContaPage />} />
              <Route path="newsletter" element={<StaffRoute><Newsletter /></StaffRoute>} />
              <Route path="meta-ads" element={<StaffRoute><MetaAdsMapping /></StaffRoute>} />
            </Route>

            {/* Redirect das URLs antigas do CRM */}
            <Route path="/app/*" element={<Navigate to="/crm" replace />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
