import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, CheckCircle2, CircleDashed, Clock3, Gift, Users, Wallet } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { ErrorBlock, LoadingBlock } from "@/components/panel/ui";
import { formatCents, formatPercent } from "@/lib/format";
import { dashboardStatsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Visão geral — Painel dos Noivos" }] }),
  component: DashboardPage,
});

const COLORS = ["#526b50", "#c6a45e", "#bd7664"];
const weddingTimestamp = new Date("2027-05-21T17:00:00-03:00").getTime();
const getCountdown = () => {
  const remaining = Math.max(0, weddingTimestamp - Date.now());
  return {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining % 86400000) / 3600000),
    minutes: Math.floor((remaining % 3600000) / 60000),
    seconds: Math.floor((remaining % 60000) / 1000),
  };
};

function Metric({ label, value, hint, icon: Icon, tone = "olive", delay = 0 }: {
  label: string; value: string; hint: string; icon: typeof Users; tone?: "olive" | "gold" | "rose"; delay?: number;
}) {
  const styles = { olive: "bg-primary/8 text-primary", gold: "bg-gold-soft text-gold-foreground", rose: "bg-rose-50 text-rose-700" };
  return <article className="future-card animate-rise rounded-[24px] p-5 sm:p-6" style={{animationDelay:`${delay}ms`}}>
    <div className="flex items-start justify-between gap-3"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">{label}</p><span className={`grid size-10 place-items-center rounded-2xl ${styles[tone]}`}><Icon size={18}/></span></div>
    <p className="mt-5 font-serif text-[42px] leading-none tracking-tight text-foreground tabular-nums">{value}</p>
    <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
    <div className="mt-5 h-px bg-gradient-to-r from-gold/60 via-border to-transparent"/>
  </article>;
}

function Panel({title,subtitle,children,action}:{title:string;subtitle:string;children:React.ReactNode;action?:React.ReactNode}) {
  return <section className="future-card rounded-[26px] p-5 sm:p-6"><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[25px] leading-tight text-foreground">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div>{action}</div>{children}</section>;
}

function DashboardPage() {
  const stats = useQuery(dashboardStatsQuery);
  const [countdown, setCountdown] = useState(getCountdown);
  const [emailTestState, setEmailTestState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [emailTestMessage, setEmailTestMessage] = useState("");
  const sendEmailTest = async () => {
    setEmailTestState("sending");
    setEmailTestMessage("");
    const { data, error } = await supabase.functions.invoke("test-rsvp-flow", { body: {} });
    if (error || !data?.ok) {
      setEmailTestState("error");
      setEmailTestMessage(data?.error || error?.message || "Não foi possível enviar o e-mail de teste.");
      return;
    }
    if (data.emailNotification?.sent) {
      setEmailTestState("sent");
      setEmailTestMessage("Fluxo integrado concluído: confirmação fictícia registrada, e-mail aceito pelo Resend e registros temporários removidos. Confira as caixas de entrada.");
    } else {
      setEmailTestState("error");
      setEmailTestMessage(`Os registros temporários foram removidos, mas a notificação não foi enviada: ${data.emailNotification?.reason || "motivo não informado"}.`);
    }
  };
  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <>
    <div className="mx-auto mb-10 flex w-full max-w-[1200px] flex-col gap-8">
      <div className="animate-page-in space-y-4">
        <h1 className="max-w-5xl font-serif text-4xl leading-[1.08] tracking-tight text-foreground sm:text-5xl xl:text-[58px]">Cada detalhe, <span className="italic text-primary">em perfeita</span> harmonia.</h1>
        <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">A central de comando de Rute & Pablo. Acompanhe confirmações, convidados e a evolução dos preparativos em um só lugar.</p>
      </div>
      <div className="future-card rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-sm font-semibold text-foreground">Validação integrada de confirmação e e-mail</p><p className="mt-1 text-xs text-muted-foreground">Executa o fluxo real de RSVP com convidados temporários, envia a notificação e remove os registros de teste automaticamente.</p></div>
          <button type="button" onClick={sendEmailTest} disabled={emailTestState === "sending"} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity disabled:opacity-50">{emailTestState === "sending" ? "Executando…" : "Executar teste integrado"}</button>
        </div>
        {emailTestMessage ? <p role="status" className={`mt-3 text-xs ${emailTestState === "error" ? "text-destructive" : "text-primary"}`}>{emailTestMessage}</p> : null}
      </div>
      <div className="future-card future-grid shimmer-line animate-rise relative w-full rounded-[28px] px-6 py-8 text-center sm:px-10" style={{animationDelay:"120ms"}}>
        <div className="relative z-10 flex items-center justify-center gap-2"><CalendarDays size={17} className="text-primary"/><span className="text-[10px] font-bold tracking-[.22em] text-gold-foreground">CONTAGEM REGRESSIVA</span></div>
        <div className="relative z-10 mx-auto mt-7 grid max-w-[600px] grid-cols-4 gap-2 sm:gap-5">
          {[{value:countdown.days,label:"dias"},{value:countdown.hours,label:"horas"},{value:countdown.minutes,label:"minutos"},{value:countdown.seconds,label:"segundos"}].map((item)=><div key={item.label} className="flex min-w-0 flex-col items-center">
            <span className="font-serif text-4xl leading-none text-foreground tabular-nums sm:text-6xl">{String(item.value).padStart(2,"0")}</span>
            <span className="mt-3 text-[9px] font-semibold uppercase tracking-[.16em] text-muted-foreground sm:text-[10px]">{item.label}</span>
          </div>)}
        </div>
        <p className="relative z-10 mt-8 text-[11px] font-semibold tracking-[.18em] text-primary">21.05.2027</p>
      </div>
    </div>

    {stats.isPending?<LoadingBlock label="Sincronizando indicadores do casamento…"/>:stats.isError?<ErrorBlock error={stats.error}/>:<>
      {stats.data.guests_total===0?<div role="status" className="mb-6 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-sm text-gold-foreground">A lista de convidados ainda não possui pessoas cadastradas.</div>:null}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <Metric label="Convidados cadastrados" value={String(stats.data.guests_total)} hint={`${stats.data.invitations_total} convites familiares registrados`} icon={Users} delay={40}/>
        <Metric label="Presenças confirmadas" value={String(stats.data.confirmed)} hint={formatPercent(stats.data.guests_total?stats.data.confirmed/stats.data.guests_total:0)+" do total de convidados"} icon={CheckCircle2} delay={100}/>
        <Metric label="Aguardando resposta" value={String(stats.data.pending)} hint="Confirmações ainda pendentes" icon={Clock3} tone="gold" delay={160}/>
        <Metric label="Recebimento confirmado" value={formatCents(stats.data.received_cents)} hint={`${stats.data.payments_paid} pagamentos efetivamente confirmados`} icon={Wallet} delay={220}/>
      </div>

      <div className="mb-8 grid gap-5 xl:grid-cols-[1.12fr_.88fr]">
        <Panel title="Radar de confirmações" subtitle="Distribuição atual do RSVP · dados sincronizados com o cadastro" action={<Link to="/convidados" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Abrir convidados <ArrowUpRight size={14}/></Link>}>
          <div className="grid items-center gap-4 md:grid-cols-[minmax(190px,.8fr)_1fr]">
            <div className="relative mx-auto h-[220px] w-full max-w-[260px]">
              {stats.data.guests_total>0?<><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name:"Confirmados",value:stats.data.confirmed},{name:"Pendentes",value:stats.data.pending},{name:"Recusas",value:stats.data.declined}].filter(x=>x.value>0)} dataKey="value" nameKey="name" innerRadius={68} outerRadius={94} paddingAngle={4} stroke="none">{[stats.data.confirmed,stats.data.pending,stats.data.declined].filter(x=>x>0).map((_,i)=><Cell key={i} fill={COLORS[[stats.data.confirmed,stats.data.pending,stats.data.declined].slice(0,i+1).filter(x=>x>0).length-1]}/>)}</Pie><Tooltip formatter={(value)=>[value,"Pessoas"]}/></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="font-serif text-4xl text-foreground">{formatPercent((stats.data.confirmed+stats.data.declined)/stats.data.guests_total)}</span><span className="text-[9px] font-bold uppercase tracking-[.18em] text-muted-foreground">respondidos</span></div></>:<div className="grid h-full place-items-center text-xs text-muted-foreground">Sem dados disponíveis</div>}
            </div>
            <div className="grid gap-3">
              {[{name:"Confirmados",value:stats.data.confirmed,color:COLORS[0],icon:CheckCircle2},{name:"Pendentes",value:stats.data.pending,color:COLORS[1],icon:CircleDashed},{name:"Recusas",value:stats.data.declined,color:COLORS[2],icon:Users}].map(item=><div key={item.name} className="rounded-2xl border border-border/70 bg-white/60 p-3"><div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-xs font-semibold text-foreground"><span className="size-2 rounded-full" style={{background:item.color}}/>{item.name}</span><span className="font-serif text-2xl tabular-nums text-foreground">{item.value}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-all duration-1000" style={{width:`${stats.data.guests_total?item.value/stats.data.guests_total*100:0}%`,background:item.color}}/></div></div>)}
            </div>
          </div>
        </Panel>

        <Panel title="Presentes & recebimentos" subtitle="Visão financeira com critérios conservadores de contabilização">
          <div className="grid gap-3">
            <div className="rounded-2xl bg-primary p-4 text-primary-foreground"><div className="flex items-center justify-between"><span className="text-[9px] font-bold uppercase tracking-[.18em] text-primary-foreground/70">Valor efetivamente recebido</span><Wallet size={17}/></div><p className="mt-3 font-serif text-3xl">{formatCents(stats.data.received_cents)}</p><p className="mt-1 text-[10px] text-primary-foreground/70">{stats.data.payments_paid} pagamentos confirmados</p></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border bg-white/65 p-4"><div className="flex items-center gap-2 text-muted-foreground"><Gift size={14}/><span className="text-[10px] font-semibold">Presentes pagos</span></div><p className="mt-2 font-serif text-3xl text-foreground">{stats.data.gifts_paid}</p><p className="text-[10px] text-muted-foreground">de {stats.data.gifts_total} cadastrados</p></div>
              <div className="rounded-2xl border bg-gold-soft/55 p-4"><div className="flex items-center gap-2 text-gold-foreground"><Clock3 size={14}/><span className="text-[10px] font-semibold">Em análise</span></div><p className="mt-2 font-serif text-2xl text-foreground">{formatCents(stats.data.manual_review_cents)}</p><p className="text-[10px] text-muted-foreground">{stats.data.manual_review_count} lançamentos</p></div>
            </div>
            <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs"><span className="text-muted-foreground">Cobranças pendentes</span><span className="font-semibold text-foreground">{formatCents(stats.data.pending_cents)} <span className="font-normal text-muted-foreground">· {stats.data.pending_count}</span></span></div>
          </div>
        </Panel>
      </div>

      <footer className="mt-12 border-t border-border/70 pt-8 pb-2 text-center">
        <p className="font-serif text-2xl text-foreground">Rute & Pablo</p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-[.2em] text-muted-foreground">21 de maio de 2027</p>
      </footer>
    </>}
  </>;
}
