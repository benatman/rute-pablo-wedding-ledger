import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Armchair, Users, Save } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, LoadingBlock, ErrorBlock, Field } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { guestsQuery, invitationsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/mesas")({
  head: () => ({ meta: [{ title: "Setorização de mesas — Painel dos Noivos" }] }),
  component: TablesPage,
});

function TablesPage() {
  const qc = useQueryClient();
  const guests = useQuery(guestsQuery);
  const invitations = useQuery(invitationsQuery);
  const [assignments, setAssignments] = useState<Record<string,string>>({});
  const [groupAssignments, setGroupAssignments] = useState<Record<string,string>>({});
  const [filter, setFilter] = useState("");
  const rows = guests.data ?? [];
  const tables = useMemo(() => [...new Set(rows.map(g => assignments[g.id] ?? g.table_label ?? g.invitation.table_label).filter((v):v is string=>!!v.trim()))].sort((a,b)=>a.localeCompare(b,"pt-BR",{numeric:true})),[rows,assignments]);
  const mutation = useMutation({
    mutationFn: async () => {
      for (const [invitationId, label] of Object.entries(groupAssignments)) {
        const { error } = await supabase.from("invitations").update({ table_label: label.trim() || null }).eq("id", invitationId);
        if (error) throw error;
      }
      for (const [guestId, label] of Object.entries(assignments)) {
        const { error } = await supabase.from("guests").update({ table_label: label.trim() || null }).eq("id", guestId);
        if (error) throw error;
      }
    },
    onSuccess: async()=>{setAssignments({});setGroupAssignments({});await Promise.all([qc.invalidateQueries({queryKey:["guests"]}),qc.invalidateQueries({queryKey:["invitations"]}),qc.invalidateQueries({queryKey:["dashboard_stats"]})]);toast.success("Setorização atualizada.");},
    onError:(e)=>toast.error(e instanceof Error?e.message:"Não foi possível salvar a setorização.")
  });
  if(guests.isPending||invitations.isPending)return <LoadingBlock label="Carregando convidados e mesas…"/>;
  if(guests.isError||invitations.isError)return <ErrorBlock error={guests.error??invitations.error}/>;
  const visible=rows.filter(g=>!filter||g.full_name.toLocaleLowerCase("pt-BR").includes(filter.toLocaleLowerCase("pt-BR"))||g.invitation.group_name.toLocaleLowerCase("pt-BR").includes(filter.toLocaleLowerCase("pt-BR")));
  const grouped=new Map<string,typeof rows>();
  for(const g of visible){const key=g.invitation_id;grouped.set(key,[...(grouped.get(key)??[]),g]);}
  return <div className="space-y-7">
    <PageHeader eyebrow="Organização" title="Setorização de mesas" description="Organize os convidados por mesa. Você pode definir uma mesa para o convite inteiro e personalizar pessoas individualmente."/>
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="future-card rounded-2xl p-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">Convidados cadastrados</p><p className="mt-2 font-serif text-4xl">{rows.length}</p></div>
      <div className="future-card rounded-2xl p-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">Mesas em uso</p><p className="mt-2 font-serif text-4xl">{tables.length}</p></div>
      <div className="future-card rounded-2xl p-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">Sem mesa definida</p><p className="mt-2 font-serif text-4xl">{rows.filter(g=>!(assignments[g.id]??g.table_label??g.invitation.table_label)).length}</p></div>
    </div>
    <div className="future-card rounded-2xl p-5 sm:p-6">
      <Field label="Localizar convidado ou grupo" htmlFor="table-search"><Input id="table-search" placeholder="Digite um nome ou família" value={filter} onChange={e=>setFilter(e.target.value)}/></Field>
      <div className="mt-5 space-y-5">
        {[...grouped.entries()].map(([id,members])=>{const inv=members[0]?.invitation;if(!inv)return null;return <section key={id} className="rounded-2xl border border-border/70 bg-white/55 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><p className="font-serif text-xl">{inv.group_name}</p><p className="text-xs text-muted-foreground">Convite {inv.number} · {members.length} {members.length===1?"pessoa":"pessoas"}</p></div><div className="w-full sm:w-56"><Field label="Mesa do convite" htmlFor={`group-${id}`}><Input id={`group-${id}`} placeholder="Ex.: Mesa 01" value={groupAssignments[id]??inv.table_label??""} onChange={e=>setGroupAssignments(p=>({...p,[id]:e.target.value}))}/></Field></div></div>
          <div className="grid gap-2 sm:grid-cols-2">{members.map(g=><div key={g.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/70 px-3 py-2"><span className="min-w-0 truncate text-sm">{g.full_name}</span><Input aria-label={`Mesa de ${g.full_name}`} className="h-9 w-32 shrink-0" placeholder={groupAssignments[id]??inv.table_label??"Mesa"} value={assignments[g.id]??g.table_label??""} onChange={e=>setAssignments(p=>({...p,[g.id]:e.target.value}))}/></div>)}</div>
        </section>})}
      </div>
      {visible.length===0&&<p className="py-8 text-center text-sm text-muted-foreground">Nenhum convidado encontrado.</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className="text-xs text-muted-foreground">Campos individuais prevalecem sobre a mesa definida para o convite.</p><Button disabled={mutation.isPending||(Object.keys(assignments).length===0&&Object.keys(groupAssignments).length===0)} onClick={()=>mutation.mutate()}><Save size={16} className="mr-2"/>{mutation.isPending?"Salvando…":"Salvar setorização"}</Button></div>
    </div>
  </div>;
}
