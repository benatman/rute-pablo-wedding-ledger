import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download } from "lucide-react";
import { PageHeader, LoadingBlock, ErrorBlock, StatCard } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { guestsQuery, paymentsQuery } from "@/lib/queries";
import { countRsvp, guestCategory, guestTable, summarizePayments } from "@/lib/domain";
import { formatCents, downloadCsv, toCsv } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/relatorios")({ component: ReportsPage });
function ReportsPage(){
 const g=useQuery(guestsQuery),p=useQuery(paymentsQuery);const guests=g.data??[],payments=p.data??[];
 const r=useMemo(()=>countRsvp(guests),[guests]),fin=useMemo(()=>summarizePayments(payments),[payments]);
 const sectors=useMemo(()=>{const m=new Map<string,number>();guests.forEach(x=>{const k=guestCategory(x)??"Sem setor";m.set(k,(m.get(k)??0)+1)});return [...m.entries()]},[guests]);
 const exportAll=()=>downloadCsv("relatorio-casamento.csv",toCsv(["Nome","Grupo","Mesa","Setor","RSVP"],guests.map(x=>[x.full_name,x.invitation.group_name,guestTable(x),guestCategory(x),x.rsvp_status])));
 return <><PageHeader eyebrow="Workspace · Inteligência" title="Relatórios" description="Indicadores consolidados de convidados, confirmações e valores financeiros com base nos registros atuais." actions={<Button variant="outline" onClick={exportAll} disabled={!guests.length}><Download size={15}/> Exportar convidados CSV</Button>}/>
 {g.isPending||p.isPending?<LoadingBlock/>:g.isError?<ErrorBlock error={g.error}/>:p.isError?<ErrorBlock error={p.error}/>:<>
 <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Convidados" value={String(r.total)} hint="Pessoas cadastradas"/><StatCard label="Confirmações" value={`${r.confirmed} · ${Math.round(r.responseRate*100)}%`} hint={`${r.pending} pendentes · ${r.declined} recusas`} tone="olive"/><StatCard label="Receita confirmada" value={formatCents(fin.receivedCents)} hint={`${fin.paidCount} pagamentos`}/><StatCard label="Setores identificados" value={String(sectors.length)} hint="Distribuição atual"/></div>
 <div className="grid gap-5 xl:grid-cols-2"><section className="future-card rounded-[24px] p-5"><h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><BarChart3 size={19}/> RSVP por situação</h2>{[["Confirmados",r.confirmed],["Pendentes",r.pending],["Recusaram",r.declined]].map(([name,value])=><div key={String(name)} className="mb-4"><div className="mb-1 flex justify-between text-sm"><span>{name}</span><strong>{value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{width:`${r.total?Number(value)/r.total*100:0}%`}}/></div></div>)}</section>
 <section className="future-card rounded-[24px] p-5"><h2 className="mb-4 font-serif text-2xl">Convidados por setor</h2>{sectors.map(([name,value])=><div key={name} className="flex justify-between border-b py-3 text-sm"><span>{name}</span><strong>{value}</strong></div>)}</section></div>
 </>}</>;
}