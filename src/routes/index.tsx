import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => {
    const error = s["error"];
    const description = s["error_description"];
    return { ...(typeof error === "string" ? { error } : {}), ...(typeof description === "string" ? { error_description: description } : {}) };
  },
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      const { data } = await supabase.auth.getSession();
      if (data.session) throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({ meta: [
    { title: "Painel dos Noivos — Rute & Pablo • 21.05.2027" },
    { name: "description", content: "Acesso restrito aos noivos." },
    { property: "og:title", content: "Painel dos Noivos — Rute & Pablo" },
    { property: "og:description", content: "Acesso restrito aos noivos." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: SignInPage,
});

function SignInPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const failed = search.error !== undefined || message !== null;

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) { setMessage(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message); return; }
    await router.invalidate();
    await navigate({ to: "/dashboard" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-gold-foreground uppercase">21 · 05 · 2027</p>
        <h1 className="mt-5 text-6xl leading-none text-foreground">Rute <span className="text-gold italic">&amp;</span> Pablo</h1>
        <div className="mx-auto my-7 h-px w-24 bg-gold" />
        <p className="font-serif text-2xl text-primary">Painel dos Noivos</p>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
          Área privada para acompanhar convidados, confirmações, presentes e recebimentos. O acesso é exclusivo dos dois administradores.
        </p>
        {failed ? <div role="alert" className="mt-6 rounded-md border border-destructive/30 bg-terracotta-soft p-4 text-left text-sm text-destructive">
          <p className="font-semibold">A entrada não foi concluída.</p>
          <p className="mt-1">{message ?? (search.error === "access_denied" ? "Esta conta não tem acesso ao painel." : search.error_description ?? "Tente entrar novamente.")}</p>
        </div> : null}
        <form onSubmit={signIn} className="mt-8 space-y-3 text-left">
          <Input type="email" autoComplete="username" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input type="password" autoComplete="current-password" required placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Entrando..." : failed ? "Tentar novamente" : "Entrar"}</Button>
        </form>
        <p className="mt-4 text-xs text-muted-foreground">Acesso exclusivo. Não há cadastro público.</p>
      </div>
    </main>
  );
}
