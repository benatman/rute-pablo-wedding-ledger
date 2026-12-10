import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Users, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, LoadingBlock, ErrorBlock, StatCard, Field } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { guestsQuery } from "@/lib/queries";
import { guestTable, guestCategory } from "@/lib/domain";
import type { GuestWithInvitation } from "@/lib/domain";
import { emptyToNull } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/mesas-setores")({ component: SeatingPage });
function SeatingPage() {
 const q=useQuery(guestsQuery), queryClient=useQueryClient();
 const guests=q.data??[];
 const [drafts,setDrafts]=useState<Record<string,{table:string;category:string}>>({});
 const [groupDrafts,setGroupDrafts]=useState<Record<string,{table:string;category:string}>>({});
 const tables=useMemo(()=>{const m=new Map<string,typeof guests>();for(const g of guests){const k=guestTable(g)??"Sem mesa definida";m.set(k,[...(m.get(k)??[]),g]);}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"pt-BR",{numeric:true}));},[guests]);
 const sectors=useMemo(()=>{const m=new Map<string,number>();for(const g of guests){const k=guestCategory(g)??"Sem setor definido";m.set(k,(m.get(k)??0)+1);}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"pt-BR"));},[guests]);
 async function refresh(){await Promise.all([queryClient.invalidateQueries({queryKey:["guests"]}),queryClient.invalidateQueries({queryKey:["invitations"]}),queryClient.invalidateQueries({queryKey:["dashboard_stats"]}),queryClient.invalidateQueries({queryKey:["audit_log"]})]);}
 const savePerson=useMutation({mutationFn:async(g:GuestWithInvitation)=>{const v=drafts[g.id]??{table:guestTable(g)??"",category:guestCategory(g)??""};const {error}=await supabase.from("guests").update({table_label:emptyToNull(v.table),category:emptyToNull(v.category)}).eq("id",g.id);if(error)throw error;},onSuccess:async()=>{await refresh();toast.success("Mesa e setor da pessoa atualizados.");},onError:e=>toast.error(e.message)});
 const saveGroup=useMutation({mutationFn:async(invitationId:string)=>{const members=guests.filter(g=>g.invitation_id===invitationId);const v=groupDrafts[invitationId]??{table:members[0]?guestTable(members[0])??"":"",category:members[0]?guestCategory(members[0])??"":""};const table=emptyToNull(v.table),category=emptyToNull(v.category);const {error:invError}=await supabase.from("invitations").update({table_label:table,category}).eq("id",invitationId);if(invError)throw invError;const {error}=await supabase.from("guests").update({table_label:table,category}).eq("invitation_id",invitationId);if(error)throw error;},onSuccess:async()=>{await refresh();toast.success("Mesa e setor aplicados a todas as pessoas do grupo.");},onError:e=>toast.error(e.message)});
 return <><PageHeader eyebrow="Workspace · Organização" title="Mesas e setores" description="Edite a mesa e o setor de cada pessoa ou aplique a mesma distribuição a todo o grupo familiar."/>
 {q.isPending?<LoadingBlock/>:q.isError?<ErrorBlock error={q.error}/>:<>
 <div className="mb-6 grid gap-3 sm:grid-cols-3"><StatCard label="Convidados" value={String(guests.length)} hint="Base atual"/><StatCard label="Mesas / grupos" value={String(tables.filter(([n])=>n!=="Sem mesa definida").length)} hint="Identificações encontradas"/><StatCard label="Setores" value={String(sectors.filter(([n])=>n!=="Sem setor definido").length)} hint="Categorias existentes"/></div>
 <div className="grid gap-5">{[...new Map(guests.map(g=>[g.invitation_id,g.invitation])).values()].sort((a,b)=>a.number-b.number).map(inv=>{const members=guests.filter(g=>g.invitation_id===inv.id);const firstMember=members[0];const groupValue=groupDrafts[inv.id]??{table:firstMember?(guestTable(firstMember)??""):"",category:firstMember?(guestCategory(firstMember)??""):""};return <section key={inv.id} className="future-card rounded-[24px] p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif text-2xl">{inv.number}. {inv.group_name}</h2><p className="text-sm text-muted-foreground">{members.length} pessoa(s) · aplicar alteração ao grupo inteiro</p></div></div>
 <div className="mb-4 grid gap-3 rounded-xl border bg-white/50 p-4 sm:grid-cols-[1fr_1fr_auto]"><Field label="Mesa para todo o grupo"><Input value={groupValue.table} onChange={e=>setGroupDrafts(s=>({...s,[inv.id]:{...groupValue,table:e.target.value}}))} placeholder="Ex.: Mesa 5"/></Field><Field label="Setor para todo o grupo"><Input value={groupValue.category} onChange={e=>setGroupDrafts(s=>({...s,[inv.id]:{...groupValue,category:e.target.value}}))} placeholder="Ex.: Família"/></Field><div className="flex items-end"><Button onClick={()=>saveGroup.mutate(inv.id)} disabled={saveGroup.isPending}><Users size={16} className="mr-2"/>Aplicar ao grupo</Button></div></div>
 <div className="grid gap-3">{members.map(g=>{const v=drafts[g.id]??{table:guestTable(g)??"",category:guestCategory(g)??""};return <div key={g.id} className="grid items-end gap-3 rounded-xl border bg-white/40 p-3 sm:grid-cols-[minmax(0,1.2fr)_1fr_1fr_auto]"><div className="pb-2"><p className="font-medium">{g.full_name}</p><p className="text-xs text-muted-foreground">{g.rsvp_status==="confirmed"?"Confirmado":g.rsvp_status==="declined"?"Recusou":"Pendente"}</p></div><Field label="Mesa"><Input value={v.table} onChange={e=>setDrafts(s=>({...s,[g.id]:{...v,table:e.target.value}}))} placeholder="Mesa"/></Field><Field label="Setor"><Input value={v.category} onChange={e=>setDrafts(s=>({...s,[g.id]:{...v,category:e.target.value}}))} placeholder="Setor"/></Field><Button variant="outline" onClick={()=>savePerson.mutate(g)} disabled={savePerson.isPending}><Save size={15} className="mr-2"/>Salvar</Button></div>})}</div></section>})}</div>
 </>}</>;
}
