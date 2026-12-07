import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock3, Search, Users, XCircle, ArrowUpRight, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { ErrorBlock, LoadingBlock, PageHeader, RsvpBadge } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { countRsvp, RSVP_LABELS, type GuestWithInvitation, type RsvpStatus } from "@/lib/domain";
import { guestsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/confirmacoes")({
  head: () => ({ meta: [{ title: "Confirmação de presença — Painel dos Noivos" }] }),
  component: ConfirmacoesPage,
});

const FILTERS: { value: "all" | RsvpStatus; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "confirmed", label: "Confirmados" },
  { value: "declined", label: "Recusaram" },
];

function ConfirmacoesPage() {
  const queryClient = useQueryClient();
  const guests = useQuery(guestsQuery);
  const [filter, setFilter] = useState<"all" | RsvpStatus>("all");
  const [search, setSearch] = useState("");

  const all = guests.data ?? [];
  const counts = useMemo(() => countRsvp(all), [all]);
  const visible = useMemo(() => {
    const q = search.trim().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
    return all.filter((g) => {
      if (filter !== "all" && g.rsvp_status !== filter) return false;
      if (!q) return true;
      return g.full_name.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().includes(q)
        || g.invitation.group_name.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().includes(q);
    });
  }, [all, filter, search]);

  const updateStatus = useMutation({
    mutationFn: async ({ guest, status }: { guest: GuestWithInvitation; status: RsvpStatus }) => {
      const { error } = await supabase.from("guests").update({
        rsvp_status: status,
        rsvp_at: status === "pending" ? null : new Date().toISOString(),
      }).eq("id", guest.id);
      if (error) throw error;
    },
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["guests"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
        queryClient.invalidateQueries({ queryKey: ["audit_log"] }),
      ]);
      toast.success(`Presença de ${variables.guest.full_name} atualizada: ${RSVP_LABELS[variables.status]}.`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a confirmação."),
  });

  return <>
    <PageHeader
      eyebrow="Workspace · RSVP"
      title="Confirmação de presença"
      description="Acompanhe as respostas de cada convidado e atualize o RSVP diretamente nesta central. As mesas, setores e vínculos dos convites permanecem preservados."
      actions={<Button variant="outline" asChild><Link to="/convidados">Abrir cadastro completo <ArrowUpRight size={14}/></Link></Button>}
    />

    {guests.isPending ? <LoadingBlock label="Sincronizando confirmações…" /> : guests.isError ? <ErrorBlock error={guests.error}/> : <>
      <div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RsvpMetric label="Total de convidados" value={counts.total} hint="Pessoas cadastradas" icon={Users} />
        <RsvpMetric label="Confirmados" value={counts.confirmed} hint={`${counts.total ? Math.round(counts.confirmed / counts.total * 100) : 0}% do total`} icon={CheckCircle2} tone="olive"/>
        <RsvpMetric label="Aguardando resposta" value={counts.pending} hint="Ainda não responderam" icon={Clock3} tone="gold"/>
        <RsvpMetric label="Recusaram" value={counts.declined} hint="Presença não confirmada" icon={XCircle} tone="rose"/>
      </div>

      <section className="future-card mb-6 rounded-[24px] p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-serif text-2xl text-foreground">Acompanhamento individual</h2><p className="mt-1 text-xs text-muted-foreground">Atualize a resposta sem alterar o grupo ou a mesa do convidado.</p></div>
          <div className="relative w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" placeholder="Buscar convidado ou família" value={search} onChange={(e)=>setSearch(e.target.value)}/></div>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {FILTERS.map((item)=><Button key={item.value} size="sm" variant={filter===item.value?"default":"outline"} onClick={()=>setFilter(item.value)}>{item.label}{item.value==="all"?` · ${counts.total}`:item.value==="pending"?` · ${counts.pending}`:item.value==="confirmed"?` · ${counts.confirmed}`:` · ${counts.declined}`}</Button>)}
        </div>
        <div className="grid gap-2">
          {visible.length===0 ? <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum convidado encontrado neste filtro.</p> :
          visible.map((guest)=><article key={guest.id} className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-white/55 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-[0_12px_28px_-22px_var(--primary)] sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><p className="font-semibold text-foreground">{guest.full_name}</p><p className="mt-1 text-xs text-muted-foreground">Convite {guest.invitation.number} · {guest.invitation.group_name}{guest.table_label || guest.invitation.table_label ? ` · Mesa ${guest.table_label ?? guest.invitation.table_label}` : ""}</p><div className="mt-2"><RsvpBadge status={guest.rsvp_status}/></div></div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={guest.rsvp_status==="confirmed"?"default":"outline"} disabled={updateStatus.isPending || guest.rsvp_status==="confirmed"} onClick={()=>updateStatus.mutate({guest,status:"confirmed"})}><CheckCircle2 size={14}/> Confirmar</Button>
              <Button size="sm" variant={guest.rsvp_status==="declined"?"destructive":"outline"} disabled={updateStatus.isPending || guest.rsvp_status==="declined"} onClick={()=>updateStatus.mutate({guest,status:"declined"})}><XCircle size={14}/> Recusou</Button>
              {guest.rsvp_status!=="pending"&&<Button size="sm" variant="ghost" disabled={updateStatus.isPending} onClick={()=>updateStatus.mutate({guest,status:"pending"})}><RotateCcw size={14}/> Pendente</Button>}
            </div>
          </article>)}
        </div>
        <p className="mt-4 text-right text-[10px] uppercase tracking-[.14em] text-muted-foreground">Exibindo {visible.length} de {counts.total} convidados</p>
      </section>
    </>}
  </>;
}

function RsvpMetric({label,value,hint,icon:Icon,tone="default"}:{label:string;value:number;hint:string;icon:typeof Users;tone?:"default"|"olive"|"gold"|"rose"}) {
  const styles={default:"bg-primary/8 text-primary",olive:"bg-primary/8 text-primary",gold:"bg-gold-soft text-gold-foreground",rose:"bg-rose-50 text-rose-700"};
  return <article className="future-card rounded-[22px] p-5"><div className="flex items-center justify-between gap-2"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-muted-foreground">{label}</p><span className={`grid size-9 place-items-center rounded-xl ${styles[tone]}`}><Icon size={17}/></span></div><p className="mt-4 font-serif text-4xl tabular-nums text-foreground">{value}</p><p className="mt-2 text-xs text-muted-foreground">{hint}</p></article>;
}
