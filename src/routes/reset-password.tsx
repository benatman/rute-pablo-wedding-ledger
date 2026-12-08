import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Redefinir senha — Painel dos Noivos" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setReady(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setReady(Boolean(session));
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) { setMessage("A senha deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirmation) { setMessage("As senhas não coincidem."); return; }
    setBusy(true); setMessage(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    setMessage("Senha atualizada. Você já pode entrar no painel.");
    await supabase.auth.signOut();
    window.setTimeout(() => { void navigate({ to: "/" }); }, 1200);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-serif text-4xl text-foreground">Redefinir senha</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">Crie uma nova senha para acessar o Painel dos Noivos.</p>
        {!ready ? <p className="mt-8 rounded-md border border-border bg-muted p-4 text-sm">O link expirou ou não é válido. Solicite uma nova recuperação na tela de login.</p> :
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2"><Label htmlFor="new-password">Nova senha</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="confirm-password">Confirme a senha</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></div>
            {message && <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm">{message}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Salvando…" : "Salvar nova senha"}</Button>
          </form>}
      </div>
    </main>
  );
}
