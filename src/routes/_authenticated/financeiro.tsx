import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Wallet, CircleDollarSign, Clock3, ReceiptText } from "lucide-react";

import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/panel/ui";
import { paymentsQuery } from "@/lib/queries";
import { summarizePayments, PAYMENT_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_ORIGIN_LABELS } from "@/lib/domain";
import { formatCents, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — Painel dos Noivos" }] }),
  component: FinancePage,
});

function FinancePage(){
 const query=useQuery(paymentsQuery);
 const payments=query.data??[];
 const summary=useMemo(()=>summarizePayments(payments),[payments]);
 const cards=[
  {label:"Recebido e confirmado",value:formatCents(summary.receivedCents),detail:`${summary.paidCount} pagamentos`,icon:Wallet},
  {label:"Aguardando confirmação",value:formatCents(summary.pendingCents),detail:`${summary.pendingCount} cobranças`,icon:Clock3},
  {label:"Em revisão manual",value:formatCents(summary.reviewCents),detail:`${summary.reviewCount} lançamentos`,icon:ReceiptText},
  {label:"Estornos",value:formatCents(summary.refundedCents),detail:`${summary.refundedCount} pagamentos`,icon:CircleDollarSign},
 ];
 return <div className="space-y-7">
  <PageHeader eyebrow="Organização" title="Financeiro" description="Acompanhe pagamentos, recebimentos e cobranças. Somente pagamentos confirmados entram no total recebido."/>
  {query.isPending?<LoadingBlock label="Consultando pagamentos…"/>:query.isError?<ErrorBlock error={query.error}/>:<>
   <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">{cards.map(c=>{const Icon=c.icon;return <article key={c.label} className="future-card rounded-2xl p-5"><div className="flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">{c.label}</p><Icon size={18} className="text-primary"/></div><p className="mt-4 font-serif text-3xl tabular-nums">{c.value}</p><p className="mt-2 text-xs text-muted-foreground">{c.detail}</p></article>})}</div>
   <section className="future-card overflow-hidden rounded-2xl"><div className="border-b border-border/70 p-5"><h2 className="font-serif text-2xl">Movimentações</h2><p className="mt-1 text-xs text-muted-foreground">Registros financeiros existentes no banco de dados.</p></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground"><tr>{["Data","Pagador","Método","Origem","Valor","Situação"].map(x=><th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody>{payments.map(p=><tr key={p.id} className="border-t border-border/60"><td className="px-4 py-3">{formatDateTime(p.created_at)}</td><td className="px-4 py-3">{p.payer_name??p.payer_email??"Não informado"}</td><td className="px-4 py-3">{PAYMENT_METHOD_LABELS[p.method]}</td><td className="px-4 py-3">{PAYMENT_ORIGIN_LABELS[p.origin]}</td><td className="px-4 py-3 font-medium">{formatCents(p.paid_amount_cents??p.amount_cents)}</td><td className="px-4 py-3"><span className="rounded-full border px-2.5 py-1 text-xs">{PAYMENT_STATUS_LABELS[p.status]}</span></td></tr>)}</tbody></table></div>
    {payments.length===0&&<p className="p-10 text-center text-sm text-muted-foreground">Nenhuma movimentação financeira registrada.</p>}
   </section>
  </>}
 </div>;
}
