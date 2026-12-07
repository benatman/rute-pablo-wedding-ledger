import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, Users } from "lucide-react";
import { PageHeader, LoadingBlock, ErrorBlock, StatCard } from "@/components/panel/ui";
import { guestsQuery } from "@/lib/queries";
import { guestTable, guestCategory } from "@/lib/domain";

export const Route = createFileRoute("/_authenticated/mesas-setores")({ component: SeatingPage });
function SeatingPage() {
 const q=useQuery(guestsQuery);
 const guests=q.data??[];
 const tables=useMemo(()=>{const m=new Map<string,typeof guests>();for(const g of guests){const k=guestTable(g)??"Sem mesa definida";m.set(k,[...(m.get(k)??[]),g]);}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"pt-BR",{numeric:true}));},[guests]);
 const sectors=useMemo(()=>{const m=new Map<string,number>();for(const g of guests){const k=guestCategory(g)??guestCategory(g.invitation as any)??"Sem setor definido";m.set(k,(m.get(k)??0)+1);}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],"pt-BR"));},[guests]);
 return <><PageHeader eyebrow="Workspace · Organização" title="Mesas e setores" description="Visão consolidada da distribuição atual. Esta tela é somente leitura para preservar integralmente a setorização e as mesas já atribuídas."/>
 {q.isPending?<LoadingBlock/>:q.isError?<ErrorBlock error={q.error}/>:<>
 <div className="mb-6 grid gap-3 sm:grid-cols-3"><StatCard label="Convidados" value={String(guests.length)} hint="Base atual"/><StatCard label="Mesas / grupos" value={String(tables.filter(([n])=>n!=="Sem mesa definida").length)} hint="Identificações encontradas"/><StatCard label="Setores" value={String(sectors.filter(([n])=>n!=="Sem setor definido").length)} hint="Categorias existentes"/></div>
 <div className="grid gap-5 xl:grid-cols-2"><section className="future-card rounded-[24px] p-5"><h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><LayoutGrid size={19}/> Distribuição por mesa</h2><div className="grid gap-3 sm:grid-cols-2">{tables.map(([name,list])=><article key={name} className="rounded-2xl border bg-white/60 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{name}</h3><span className="text-xs text-muted-foreground">{list.length} pessoas</span></div><p className="mt-2 text-xs leading-5 text-muted-foreground">{list.map(g=>g.full_name).join(" · ")}</p></article>)}</div></section>
 <section className="future-card rounded-[24px] p-5"><h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><Users size={19}/> Distribuição por setor</h2><div className="grid gap-3">{sectors.map(([name,count])=><div key={name} className="rounded-2xl border bg-white/60 p-4"><div className="flex justify-between gap-3"><span className="font-medium">{name}</span><span className="text-sm text-muted-foreground">{count} convidados</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${guests.length?count/guests.length*100:0}%`}}/></div></div>)}</div></section></div>
 </>}</>;
}