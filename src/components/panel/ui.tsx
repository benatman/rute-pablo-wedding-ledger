import type { ComponentProps, ReactNode } from "react";

import { Label } from "@/components/ui/label";
import {
  PAYMENT_STATUS_LABELS,
  RSVP_LABELS,
  type PaymentStatus,
  type RsvpStatus,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-gold/30 pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-[10px] font-bold tracking-[0.24em] text-gold-foreground uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl">{title}</h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "olive" | "gold" | "terracotta";
}) {
  return (
    <div
      className={cn(
        "future-card rounded-[22px] p-5 sm:p-6",
        tone === "olive" && "border-primary/25 bg-olive-soft",
        tone === "gold" && "border-gold/40 bg-gold-soft",
        tone === "terracotta" && "border-destructive/20 bg-terracotta-soft",
      )}
    >
      <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-2 font-serif text-4xl leading-none text-foreground">{value}</p>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const pill = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";

export function RsvpBadge({ status }: { status: RsvpStatus }) {
  return (
    <span
      className={cn(
        pill,
        status === "confirmed" && "border-primary/30 bg-olive-soft text-primary",
        status === "pending" && "border-gold/50 bg-gold-soft text-gold-foreground",
        status === "declined" && "border-destructive/30 bg-terracotta-soft text-destructive",
      )}
    >
      {RSVP_LABELS[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={cn(
        pill,
        status === "paid" && "border-primary/30 bg-olive-soft text-primary",
        (status === "pending" || status === "manual_review") &&
          "border-gold/50 bg-gold-soft text-gold-foreground",
        (status === "refunded" || status === "canceled" || status === "failed") &&
          "border-destructive/30 bg-terracotta-soft text-destructive",
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-gold/50 bg-gold-soft/40 px-6 py-10 text-center">
      <h2 className="text-2xl text-foreground">{title}</h2>
      {children ? (
        <div className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}

export function LoadingBlock({ label = "Carregando…" }: { label?: string }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{label}</p>;
}

export function ErrorBlock({ error }: { error: unknown }) {
  return (
    <div role="alert" className="rounded-md border border-destructive/30 bg-terracotta-soft p-4 text-sm text-destructive">
      Não foi possível carregar os dados. {error instanceof Error ? error.message : ""}
    </div>
  );
}
