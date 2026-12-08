import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ErrorBlock, LoadingBlock } from "@/components/panel/ui";
import { supabase } from "@/integrations/supabase/client";
import { isAdminQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window === "undefined") throw redirect({ to: "/" });
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/" });
    return { user: { id: data.user.id, email: data.user.email ?? null, name: data.user.user_metadata?.name ?? null } };
  },
  component: PanelLayout,
});

const NAV = [
  { to: "/dashboard", label: "Visão geral" },
  { to: "/convidados", label: "Convidados" },
  { to: "/importacao", label: "Importação" },
] as const;

function AccountControls() {
  const router = useRouter();
  const { user } = Route.useRouteContext();
  const recoverPassword = async () => {
    if (!user.email) { toast.error("Não foi possível identificar o e-mail desta conta."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, { redirectTo: window.location.origin + "/redefinir-senha" });
    if (error) toast.error("Não foi possível enviar o link de recuperação.");
    else toast.success("Enviamos um link para redefinir sua senha.");
  };
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="max-w-48 truncate text-xs text-muted-foreground">{user.name ?? user.email ?? "Conta conectada"}</span>
      <Button variant="outline" size="sm" onClick={() => void recoverPassword()}>Minha conta</Button>
      <Button variant="ghost" size="sm" onClick={() => {
        void supabase.auth.signOut().then(({ error }) => {
          if (error) toast.error("Não foi possível sair.");
          else void router.navigate({ to: "/" });
        });
      }}>Sair</Button>
    </div>
  );
}

function PanelLayout() {
  const { user } = Route.useRouteContext();
  const access = useQuery(isAdminQuery(user.id));
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="font-serif text-2xl leading-tight text-foreground">
              Painel dos Noivos <span className="text-gold">—</span> Rute &amp; Pablo
            </p>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-gold-foreground uppercase">21.05.2027</p>
          </div>
          <AccountControls />
        </div>
        {access.data === true ? (
          <nav aria-label="Seções do painel" className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-8">
            <ul className="flex gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}
                    className="block border-b-2 border-transparent px-3 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                    activeProps={{ className: "border-primary! text-primary!" }}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        {access.isPending ? <LoadingBlock label="Verificando acesso…" /> :
          access.isError ? <ErrorBlock error={access.error} /> :
          access.data ? <Outlet /> :
          <div className="mx-auto max-w-xl py-10 text-center">
            <h1 className="text-4xl text-foreground">Acesso pendente</h1>
            <div className="mx-auto my-6 h-px w-20 bg-gold" />
            <p className="text-sm text-muted-foreground">
              Esta conta está conectada, mas ainda não foi autorizada como administradora do painel.
              Somente as contas de Rute e Pablo têm acesso aos dados. Nenhuma informação é exibida até a autorização.
            </p>
          </div>}
      </main>
    </div>
  );
}
