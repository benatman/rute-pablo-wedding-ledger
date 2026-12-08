import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, History, Users } from "lucide-react";
import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/panel/ui";
import { auditQuery, adminAccountsQuery } from "@/lib/queries";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/configuracoes")({ component: SettingsPage });
function SettingsPage(){
 const audit=useQuery(auditQuery),admins=useQuery(adminAccountsQuery);
 return <><PageHeader eyebrow="Workspace · Administração" title="Configurações" description="Área de segurança, contas administrativas e histórico de alterações. As permissões continuam controladas pelo Supabase."/>
 {audit.isPending||admins.isPending?<LoadingBlock/>:audit.isError?<ErrorBlock error={audit.error}/>:admins.isError?<ErrorBlock error={admins.error}/>:<>
 <div className="mb-6 grid gap-4 lg:grid-cols-2"><section className="future-card rounded-[24px] p-5"><h2 className="mb-3 flex items-center gap-2 font-serif text-2xl"><ShieldCheck size={19}/> Segurança do painel</h2><p className="text-sm leading-6 text-muted-foreground">Acesso protegido por autenticação e validação de perfil administrador. Nenhuma configuração de acesso será alterada nesta tela.</p><p className="mt-4 rounded-xl bg-primary/8 p-3 text-xs text-primary">Sessões e permissões são verificadas diretamente no Supabase.</p></section><section className="future-card rounded-[24px] p-5"><h2 className="mb-3 flex items-center gap-2 font-serif text-2xl"><Users size={19}/> Administradores</h2>{admins.data.map(a=><div key={a.user_id} className="border-b py-3 last:border-0"><p className="text-sm font-medium">{a.display_name??a.email}</p><p className="text-xs text-muted-foreground">{a.email}</p></div>)}{admins.data.length===0&&<p className="text-sm text-muted-foreground">Nenhuma conta administrativa adicional registrada.</p>}</section></div>
 <section className="future-card rounded-[24px] p-5"><h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><History size={19}/> Histórico recente</h2><div className="grid gap-3">{audit.data.slice(0,40).map(a=><article key={a.id} className="flex flex-col justify-between gap-1 border-b border-border/60 pb-3 sm:flex-row sm:items-center"><div><p className="text-sm font-medium">{a.action} · {a.table_name}</p><p className="text-xs text-muted-foreground">Registro {a.record_id}</p></div><time className="text-xs text-muted-foreground">{formatDateTime(a.created_at)}</time></article>)}{audit.data.length===0&&<p className="py-8 text-center text-sm text-muted-foreground">Ainda não há eventos no histórico.</p>}</div></section>
 </>}</>;
}