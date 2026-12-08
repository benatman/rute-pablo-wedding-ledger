import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, Mail, LockKeyhole, Database } from "lucide-react";

import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/panel/ui";
import { adminAccountsQuery } from "@/lib/queries";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/configuracoes")({
 head:()=>({meta:[{title:"Configurações — Painel dos Noivos"}]}),
 component:SettingsPage,
});

function SettingsPage(){
 const accounts=useQuery(adminAccountsQuery);
 const router=useRouter();
 const {data:{user}}=supabase.auth.getUser?{data:{user:null}}:{data:{user:null}};
 const reset=async()=>{
  const {data}=await supabase.auth.getSession();
  const email=data.session?.user.email;
  if(!email){toast.error("Não foi possível identificar a conta.");return;}
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/redefinir-senha"});
  if(error)toast.error("Não foi possível enviar o link de recuperação.");else toast.success("Link de redefinição enviado para seu e-mail.");
 };
 return <div className="space-y-7">
  <PageHeader eyebrow="Organização" title="Configurações" description="Ajustes de acesso e informações do ambiente administrativo."/>
  <section className="future-card rounded-2xl p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><ShieldCheck size={20}/></span><div><h2 className="font-serif text-2xl">Administradores autorizados</h2><p className="text-xs text-muted-foreground">Somente contas com permissão administrativa visualizam os dados do painel.</p></div></div>
   {accounts.isPending?<LoadingBlock/>:accounts.isError?<ErrorBlock error={accounts.error}/>:<div className="mt-5 grid gap-3 sm:grid-cols-2">{accounts.data.map(a=><div key={a.user_id} className="rounded-xl border border-border/70 bg-white/60 p-4"><div className="flex items-center gap-2"><Mail size={15} className="text-primary"/><span className="text-sm font-semibold">{a.display_name??"Administrador"}</span></div><p className="mt-2 break-all text-xs text-muted-foreground">{a.email}</p><span className="mt-3 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary"><ShieldCheck size={12}/> Administrador</span></div>)}</div>}
  </section>
  <section className="future-card rounded-2xl p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold-foreground"><LockKeyhole size={20}/></span><div><h2 className="font-serif text-2xl">Segurança da conta</h2><p className="text-xs text-muted-foreground">Gerencie a senha da sua conta sem expor credenciais no painel.</p></div></div><Button variant="outline" className="mt-5" onClick={()=>void reset()}>Enviar link para redefinir minha senha</Button></section>
  <section className="future-card rounded-2xl p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Database size={20}/></span><div><h2 className="font-serif text-2xl">Dados e privacidade</h2><p className="text-xs text-muted-foreground">Os registros são armazenados no Supabase e protegidos pelas permissões do banco. O site dos convidados permanece separado deste painel.</p></div></div></section>
 </div>;
}
