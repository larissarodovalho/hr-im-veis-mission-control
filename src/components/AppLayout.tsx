import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "@/lib/router-compat";
import {
  LayoutDashboard,
  Users as UsersIcon,
  MessageSquare,
  Calendar,
  Phone,
  MapPin,
  Briefcase,
  LogOut,
  Settings,
  BarChart3,
  UserCog,
  CalendarRange,
  Menu,
  Building2,
  Home,
  HandCoins,
  FileSignature,
  Mail,
  ListTodo,
  UserCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/hooks/useRole";
import { useWhatsAppUnread } from "@/hooks/useWhatsAppUnread";
import { useMenuAccess, MenuKey } from "@/hooks/useMenuAccess";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import NotificacoesBell from "@/components/NotificacoesBell";
import logoWhite from "@/assets/brand/hr-imoveis-logo-white.png";
import logoBlack from "@/assets/brand/hr-imoveis-logo.png";

type NavItem = { to: string; icon: any; label: string; end?: boolean | undefined; key: MenuKey };
const baseNav: NavItem[] = [
  { to: "/crm", icon: LayoutDashboard, label: "Dashboard", end: true, key: "dashboard" },
  { to: "/crm/leads", icon: UsersIcon, label: "Leads", key: "leads" },
  { to: "/crm/contas", icon: Building2, label: "Contas", key: "contas" },
  { to: "/crm/oportunidades", icon: HandCoins, label: "Oportunidades", key: "oportunidades" },
  { to: "/crm/imoveis", icon: Home, label: "Imóveis", key: "imoveis" },
  { to: "/crm/whatsapp", icon: MessageSquare, label: "WhatsApp", key: "whatsapp" },
  { to: "/crm/reunioes", icon: Calendar, label: "Reuniões", key: "reunioes" },
  { to: "/crm/ligacoes", icon: Phone, label: "Ligações", key: "ligacoes" },
  { to: "/crm/visitas", icon: MapPin, label: "Visitas", key: "visitas" },
  { to: "/crm/agenda", icon: CalendarRange, label: "Agenda", key: "agenda" },
  { to: "/crm/tarefas", icon: ListTodo, label: "Tarefas", key: "tarefas" },
  { to: "/crm/minha-carteira", icon: Briefcase, label: "Minha Carteira", key: "minha-carteira" },
  { to: "/crm/documentos", icon: FileSignature, label: "Documentos", key: "documentos" },
  { to: "/crm/contratos", icon: FileSignature, label: "Contratos", key: "contratos" },
];
const adminNav: NavItem[] = [
  { to: "/crm/relatorios", icon: BarChart3, label: "Relatórios", key: "relatorios" },
  { to: "/crm/carteira", icon: Briefcase, label: "Distribuição de Carteira", key: "carteira" },
  { to: "/crm/newsletter", icon: Mail, label: "Newsletter", key: "newsletter" },
  { to: "/crm/usuarios", icon: UserCog, label: "Usuários", key: "usuarios" },
  { to: "/crm/configuracoes", icon: Settings, label: "Configurações", key: "configuracoes" },
];
const personalNav: NavItem[] = [
  { to: "/crm/minha-conta", icon: UserCircle, label: "Minha conta", key: "minha-conta" },
];

export default function AppLayout() {
  const { signOut, user, isSecretariaOnly } = useAuth();
  const { isAdmin } = useRole();
  const navigate = useNavigate();
  const location = useLocation();
  const { unread: waUnread } = useWhatsAppUnread();
  const { canAccess } = useMenuAccess();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);

  useEffect(() => {
    if (isSecretariaOnly && location.pathname !== "/crm/agenda" && location.pathname !== "/crm/minha-conta") {
      navigate("/crm/agenda", { replace: true });
    }
  }, [isSecretariaOnly, location.pathname, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const allItems = [...baseNav, ...adminNav, ...personalNav];
  const nav = allItems.filter((item) => {
    if ((item.key === "usuarios" || item.key === "configuracoes") && !isAdmin) return false;
    return canAccess(item.key);
  });

  const SidebarContent = ({ onNavigate }: { onNavigate?: (() => void) | undefined }) => (
    <>
      <div className="flex items-center justify-center px-5 py-6 border-b border-sidebar-border bg-sidebar">
        <img src={logoWhite} alt="HR Imóveis" className="h-20 w-auto object-contain" />
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-4 overflow-y-auto scrollbar-hide">
        {nav.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            {...(end !== undefined ? { end } : {})}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                  : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )
            }
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1">{label}</span>
            {to === "/crm/whatsapp" && waUnread > 0 && (
              <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center">
                {waUnread > 9 ? "9+" : waUnread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <div className="px-3 py-2 text-xs text-sidebar-foreground/60 truncate">{user?.email}</div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" /> Sair
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background overscroll-none">
      <aside
        className={cn(
          "hidden md:flex flex-col bg-sidebar text-sidebar-foreground transition-all duration-300 overflow-hidden",
          desktopOpen ? "w-64" : "w-0"
        )}
      >
        <div className="w-64 flex flex-col h-full">
          <SidebarContent />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="p-0 w-64 bg-sidebar text-sidebar-foreground border-sidebar-border flex flex-col"
        >
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <header className="flex items-center gap-2 border-b bg-background px-3 py-2 shrink-0 sticky top-0 z-30">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (typeof window !== "undefined" && window.innerWidth < 768) {
                setMobileOpen(true);
              } else {
                setDesktopOpen((v) => !v);
              }
            }}
            aria-label="Alternar menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <img src={logoBlack} alt="HR Imóveis" className="h-8 w-auto object-contain md:hidden" />
          <div className="ml-auto">
            <NotificacoesBell />
          </div>
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y [-webkit-overflow-scrolling:touch]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
