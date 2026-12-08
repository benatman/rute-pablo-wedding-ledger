import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Visão geral — Painel dos Noivos" }] }),
  component: DashboardPage,
});

const weddingTimestamp = new Date("2027-05-21T17:00:00-03:00").getTime();

function getCountdown() {
  const remaining = Math.max(0, weddingTimestamp - Date.now());
  return {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining % 86400000) / 3600000),
    minutes: Math.floor((remaining % 3600000) / 60000),
    seconds: Math.floor((remaining % 60000) / 1000),
  };
}

function DashboardPage() {
  const [countdown, setCountdown] = useState(getCountdown);

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { value: countdown.days, label: "dias" },
    { value: countdown.hours, label: "horas" },
    { value: countdown.minutes, label: "minutos" },
    { value: countdown.seconds, label: "segundos" },
  ];

  return (
    <section className="relative flex min-h-[calc(100vh-150px)] flex-col items-center justify-between overflow-hidden py-8 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[min(76vw,680px)] w-[min(76vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/15" />
        <div className="absolute left-1/2 top-1/2 h-[min(60vw,520px)] w-[min(60vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/10" />
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-gold/20 to-transparent" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
        <div className="mb-8 flex items-center justify-center gap-2 text-gold-foreground">
          <CalendarDays size={16} strokeWidth={1.5} />
          <span className="text-[10px] font-semibold uppercase tracking-[.28em]">Contagem regressiva</span>
        </div>

        <div className="future-card shimmer-line animate-rise relative rounded-[30px] border border-gold/20 bg-white/75 px-5 py-9 shadow-[0_24px_80px_-48px_rgba(82,107,80,.35)] backdrop-blur-xl sm:px-12 sm:py-12">
          <div className="grid grid-cols-4 gap-3 sm:gap-8">
            {units.map((unit) => (
              <div key={unit.label} className="flex min-w-0 flex-col items-center">
                <span className="font-serif text-4xl leading-none tracking-tight text-foreground tabular-nums sm:text-6xl lg:text-7xl">
                  {String(unit.value).padStart(2, "0")}
                </span>
                <span className="mt-3 text-[9px] font-semibold uppercase tracking-[.16em] text-muted-foreground sm:text-[10px]">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-8 h-px max-w-[320px] bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
          <p className="mt-5 text-[10px] font-medium uppercase tracking-[.24em] text-primary">21 · 05 · 2027 às 17h</p>
        </div>
      </div>

      <footer className="relative z-10 pt-8 text-center">
        <p className="font-serif text-2xl tracking-wide text-foreground">Rute &amp; Pablo</p>
        <p className="mt-2 text-[10px] font-semibold tracking-[.24em] text-gold-foreground">21.05.2027</p>
      </footer>
    </section>
  );
}
