import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, useLocation, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowUpRight, Armchair, ChevronRight, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, UserPlus, Upload, Wallet, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorBlock, LoadingBlock } from "@/components/panel/ui";
import { supabase } from "@/integrations/supabase/client";
import { isAdminQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window === "undefined") throw new Error("A sessão precisa ser validada no navegador.");
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const { redirect } = await import("@tanstack/react-router");
      throw redirect({ to: "/" });
    }
    return { user: { id: data.user.id, email: data.user.email ?? null, name: data.user.user_metadata?.name ?? null } };
  },
  component: PanelLayout,
});

const WORKSPACE_NAV = [
  { to: "/dashboard", label: "Visão geral", detail: "Central de comando", icon: LayoutDashboard },
  { to: "/convidados", label: "Cadastro de convidados", detail: "Lista e confirmações", icon: UserPlus },
  { to: "/importacao", label: "Importação", detail: "Dados e atualização", icon: Upload },
] as const;

const ORGANIZATION_NAV = [
  { to: "/mesas", label: "Setorização de mesas", detail: "Distribuição dos convidados", icon: Armchair },
  { to: "/financeiro", label: "Financeiro", detail: "Pagamentos e recebimentos", icon: Wallet },
  { to: "/configuracoes", label: "Configurações", detail: "Acesso e segurança", icon: Settings },
] as const;

const ALL_NAV = [...WORKSPACE_NAV, ...ORGANIZATION_NAV];mport { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, useLocation, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowUpRight, Armchair, ChevronRight, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, UserPlus, Upload, Wallet, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorBlock, LoadingBlock } from "@/components/panel/ui";
import { supabase } from "@/integrations/supabase/client";
import { isAdminQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window === "undefined") throw new Error("A sessão precisa ser validada no navegador.");
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      const { redirect } = await import("@tanstack/react-router");
      throw redirect({ to: "/" });
    }
    return { user: { id: data.user.id, email: data.user.email ?? null, name: data.user.user_metadata?.name ?? null } };
  },
  component: PanelLayout,
});

const NAV = [
  { to: "/dashboard", label: "Visão geral", detail: "Central de comando", icon: LayoutDashboard },
  { to: "/convidados", label: "Convidados", detail: "Lista e confirmações", icon: Users },
  { to: "/importacao", label: "Importação", detail: "Dados e atualização", icon: Upload },
] as const;

function AccountControls({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return <div className="relative flex items-center gap-3">
    <div className="hidden text-right sm:block"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted-foreground">Sessão protegida</p><p className="max-w-52 truncate text-xs font-medium text-foreground">{email ?? "Conta conectada"}</p></div>
    <span className="grid size-10 place-items-center rounded-2xl border border-primary/15 bg-primary/5 text-primary"><ShieldCheck size={17}/></span>
    <Button variant="ghost" size="icon" aria-label="Abrir opções da conta" onClick={()=>setOpen(!open)}><Menu size={18}/></Button>
    {open && <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-border bg-card p-2 shadow-xl"><p className="truncate px-3 py-2 text-xs text-muted-foreground">{email}</p><button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted" onClick={async()=>{const {error}=await supabase.auth.signOut();if(error){toast.error("Não foi possível sair.");return;}await router.navigate({to:"/"});}}><LogOut size={15}/> Encerrar sessão</button></div>}
  </div>;
}

function PanelLayout() {
  const { user } = Route.useRouteContext();
  const location = useLocation();
  const [mobileNav, setMobileNav] = useState(false);
  const access = useQuery(isAdminQuery(user.id));

  return <div className="min-h-screen bg-background">
    <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-[258px] flex-col overflow-hidden border-r border-sidebar-border bg-sidebar/90 px-5 py-6 backdrop-blur-xl lg:flex">
      <Link to="/dashboard" className="mb-7 flex shrink-0 items-center gap-3 px-2">
        <span className="grid size-14 shrink-0 place-items-center rounded-full border border-gold/40 bg-white/80 p-1 shadow-sm"><img src="/brand/rp-monogram.svg" alt="Monograma Rute e Pablo" className="h-full w-full object-contain"/></span>
        <span><span className="block font-serif text-xl leading-none text-foreground">Rute & Pablo</span><span className="mt-1 block text-[9px] font-bold uppercase tracking-[.24em] text-gold-foreground">Wedding command</span></span>
      </Link>
      <div className="mb-3 shrink-0 px-3 text-[9px] font-bold uppercase tracking-[.24em] text-muted-foreground">Workspace</div>
      <nav aria-label="Navegação principal" className="workspace-scroll min-h-0 min-w-0 flex-1 grid content-start gap-1 overflow-x-hidden overflow-y-auto overscroll-y-contain pr-1 pb-4 scroll-smooth">
        {WORKSPACE_NAV.map(item=>{const active=location.pathname===item.to;const Icon=item.icon;return <Link key={item.to} to={item.to} onClick={()=>setMobileNav(false)} className={`group relative flex items-center gap-3 rounded-2xl px-3 py-3.5 transition-all duration-300 ${active?"bg-primary text-primary-foreground shadow-[0_12px_30px_-16px_var(--primary)]":"text-muted-foreground hover:translate-x-1 hover:bg-white/70 hover:text-foreground"}`}><Icon size={18}/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.label}</span><span className={`mt-0.5 block text-[10px] ${active?"text-primary-foreground/70":"text-muted-foreground"}`}>{item.detail}</span></span>{active&&<ChevronRight size={15}/>}</Link>})}
        <div className="my-3 border-t border-sidebar-border/70"/>
        <div className="px-3 py-2 text-[9px] font-bold uppercase tracking-[.24em] text-muted-foreground">Organização</div>
        {ORGANIZATION_NAV.map(item=>{const active=location.pathname===item.to;const Icon=item.icon;return <Link key={item.to} to={item.to} onClick={()=>setMobileNav(false)} className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition-all duration-300 ${active?"bg-primary text-primary-foreground shadow-sm":"text-muted-foreground hover:translate-x-1 hover:bg-white/70 hover:text-foreground"}`}><Icon size={17}/><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.label}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{item.detail}</span></span>{active&&<ChevronRight size={14}/>}</Link>})}
      </nav>
      <div className="mt-3 flex shrink-0 items-center gap-2 px-2 pb-1 text-[10px] text-muted-foreground"><span className="orbit-dot size-1.5 rounded-full bg-emerald-500"/> Sistema operacional</div>
    </aside>

    <div className="lg:pl-[258px]">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-[76px] max-w-[1600px] items-center justify-between px-4 sm:px-7 xl:px-10">
          <div className="flex items-center gap-3">
            <button className="grid size-10 place-items-center rounded-xl border bg-card text-foreground lg:hidden" onClick={()=>setMobileNav(!mobileNav)} aria-label="Abrir menu">{mobileNav?<X size={18}/>:<Menu size={18}/>}</button>
            <div><p className="text-[9px] font-bold uppercase tracking-[.24em] text-gold-foreground">Private wedding office</p><p className="font-serif text-lg leading-tight text-foreground">Painel dos Noivos</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4"><div className="hidden items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-2 text-[10px] font-semibold text-primary sm:flex"><span className="orbit-dot size-1.5 rounded-full bg-emerald-500"/> LIVE SYSTEM</div><AccountControls email={user.email}/></div>
        </div>
        {mobileNav&&<nav aria-label="Menu móvel" className="workspace-scroll max-h-[calc(100vh-76px)] overflow-y-auto overscroll-y-contain border-t bg-card px-4 py-3 scroll-smooth lg:hidden"><p className="px-3 py-2 text-[9px] font-bold uppercase tracking-[.22em] text-muted-foreground">Espaço de trabalho</p>{WORKSPACE_NAV.map(item=>{const Icon=item.icon;return <Link key={item.to} to={item.to} onClick={()=>setMobileNav(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted"><Icon size={17}/>{item.label}<ArrowUpRight size={14} className="ml-auto"/></Link>})}<p className="mt-3 border-t px-3 py-3 text-[9px] font-bold uppercase tracking-[.22em] text-muted-foreground">Organização</p>{ORGANIZATION_NAV.map(item=>{const Icon=item.icon;return <Link key={item.to} to={item.to} onClick={()=>setMobileNav(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted"><Icon size={17}/>{item.label}<ArrowUpRight size={14} className="ml-auto"/></Link>})}</nav>}
      </header>
      <main className="mx-auto min-h-[calc(100vh-76px)] max-w-[1600px] px-4 py-7 sm:px-7 sm:py-9 xl:px-10">
        {access.isPending?<LoadingBlock label="Validando permissões de acesso…"/>:access.isError?<ErrorBlock error={access.error}/>:access.data?<div className="animate-page-in"><Outlet/></div>:<div className="mx-auto max-w-xl rounded-3xl border bg-card p-9 text-center shadow-sm"><ShieldCheck className="mx-auto mb-4 text-gold" size={34}/><h1 className="text-4xl text-foreground">Acesso pendente</h1><div className="mx-auto my-5 h-px w-20 bg-gold"/><p className="text-sm leading-6 text-muted-foreground">Esta conta está conectada, mas ainda não foi autorizada como administradora. Somente as contas de Rute e Pablo têm acesso aos dados. Nenhuma informação é exibida até a autorização.</p></div>}
      </main>
    </div>
  </div>;
}
