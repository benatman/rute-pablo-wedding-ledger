import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Painel dos Noivos — Rute & Pablo • 21.05.2027" },
    { name: "description", content: "Acesso restrito aos noivos." },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: SignInPage,
});

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(null);
    try {
      if (recovering) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(), password,
        });
        if (error) throw error;
        const { error: claimError } = await supabase.rpc("claim_admin_invitation");
        if (claimError) throw claimError;
        await navigate({ to: "/dashboard" });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir a operação.");
    } finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-gold-foreground uppercase">21 · 05 · 2027</p>
          <h1 className="mt-5 text-6xl leading-none text-foreground">Rute <span className="text-gold italic">&amp;</span> Pablo</h1>
          <div className="mx-auto my-7 h-px w-24 bg-gold" />
          <p className="font-serif text-2xl text-primary">Painel dos Noivos</p>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
            Área privada para acompanhar convidados, confirmações, presentes e recebimentos. Acesso exclusivo dos administradores.
          </p>
        </div>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <div className="space-y-2"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
          {!recovering && <div className="space-y-2"><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></div>}
          {message && <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">{message}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Aguarde…" : recovering ? "Enviar link de recuperação" : "Entrar"}</Button>
        </form>
        <div className="mt-4 text-center">
          <button type="button" className="text-sm text-muted-foreground underline underline-offset-4" onClick={() => { setRecovering(!recovering); setMessage(null); }}>
            {recovering ? "Voltar ao login" : "Esqueci minha senha"}
          </button>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">Não há cadastro público. Somente as contas autorizadas podem acessar os dados.</p>
      </div>
    </main>
  );
}
