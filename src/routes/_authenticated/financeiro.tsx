import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { PageHeader, LoadingBlock, ErrorBlock, PaymentBadge, StatCard } from "@/components/panel/ui";
import { paymentsQuery } from "@/lib/queries";
import { summarizePayments, PAYMENT_METHOD_LABELS, PAYMENT_ORIGIN_LABELS } from "@/lib/domain";
import { formatCents, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/financeiro")({ component: FinancePage });
function FinancePage(){
 const q=useQuery(paymentsQuery);const rows=q.data??[];const s=useMemo(()=>summarizePayments(rows),[rows]);
 return <><PageHeader eyebrow="Workspace · Controle financeiro" title="Financeiro" description="Acompanhamento de pagamentos e recebimentos registrados. Somente transações efetivamente pagas entram no total recebido."/>
 {q.isPending?<LoadingBlock/>:q.isError?<ErrorBlock error={q.error}/>:<>
 <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Recebido" value={formatCents(s.receivedCents)} hint={`${s.paidCount} pagamentos pagos`} tone="olive"/><StatCard label="Em revisão" value={formatCents(s.reviewCents)} hint={`${s.reviewCount} transações`} tone="gold"/><StatCard label="Pendente" value={formatCents(s.pendingCents)} hint={`${s.pendingCount} transações`}/><StatCard label="Estornado" value={formatCents(s.refundedCents)} hint={`${s.refundedCount} transações`} tone="terracotta"/></div>
 <section className="future-card overflow-hidden rounded-[24px] p-5"><h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><Wallet size={19}/> Movimentações</h2><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b text-[10px] uppercase tracking-wider text-muted-foreground"><tr><th className="p-3">Data</th><th className="p-3">Pagador</th><th className="p-3">Origem</th><th className="p-3">Método</th><th className="p-3">Valor</th><th className="p-3">Status</th></tr></thead><tbody>{rows.map(p=><tr key={p.id} className="border-b border-border/60 transition-colors hover:bg-white/50"><td className="p-3">{formatDateTime(p.created_at)}</td><td className="p-3">{p.payer_name??"Não identificado"}</td><td className="p-3">{PAYMENT_ORIGIN_LABELS[p.origin]}</td><td className="p-3">{PAYMENT_METHOD_LABELS[p.method]}</td><td className="p-3 font-medium">{formatCents(p.amount_cents)}</td><td className="p-3"><PaymentBadge status={p.status}/></td></tr>)}{rows.length===0&&<tr><td colSpan={6} className="p-10 text-center text-muted-foreground">Nenhuma movimentação registrada até o momento.</td></tr>}</tbody></table></div></section>
 </>}</>;
}