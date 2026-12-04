import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { ErrorBlock, LoadingBlock, PageHeader, StatCard } from "@/components/panel/ui";
import { formatCents, formatPercent } from "@/lib/format";
import { EXPECTED_GUESTS, EXPECTED_INVITATIONS } from "@/lib/guest-import";
import { dashboardStatsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Visão geral — Painel dos Noivos" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const stats = useQuery(dashboardStatsQuery);

  return (
    <>
      <PageHeader
        eyebrow="Visão geral"
        title="O grande dia, em números"
        description="Contadores calculados diretamente dos registros do painel. Somente pagamentos confirmados contam como recebidos."
      />
      {stats.isPending ? (
        <LoadingBlock />
      ) : stats.isError ? (
        <ErrorBlock error={stats.error} />
      ) : (
        <div className="grid gap-10">
          {stats.data.guests_total === 0 ? (
            <div className="rounded-md border border-gold/50 bg-gold-soft p-4 text-sm text-gold-foreground">
              <strong>Lista de convidados ainda não importada.</strong> Aguardando o PDF oficial com{" "}
              {EXPECTED_GUESTS} pessoas em {EXPECTED_INVITATIONS} convites.
            </div>
          ) : stats.data.guests_total !== EXPECTED_GUESTS ||
            stats.data.invitations_total !== EXPECTED_INVITATIONS ? (
            <div role="alert" className="rounded-md border border-destructive/30 bg-terracotta-soft p-4 text-sm text-destructive">
              A lista tem {stats.data.guests_total} pessoas em {stats.data.invitations_total} convites;
              o esperado são {EXPECTED_GUESTS} em {EXPECTED_INVITATIONS}.
            </div>
          ) : null}

          <section aria-labelledby="rsvp-heading">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id="rsvp-heading" className="text-2xl">Convidados e confirmações</h2>
              <Link to="/convidados" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Ver convidados
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard
                label="Convidados"
                value={String(stats.data.guests_total)}
                hint={`${stats.data.invitations_total} convites familiares`}
              />
              <StatCard label="Confirmados" value={String(stats.data.confirmed)} tone="olive" />
              <StatCard label="Pendentes" value={String(stats.data.pending)} tone="gold" />
              <StatCard label="Recusas" value={String(stats.data.declined)} tone="terracotta" />
              <StatCard
                label="Taxa de resposta"
                value={formatPercent(
                  stats.data.guests_total === 0
                    ? 0
                    : (stats.data.confirmed + stats.data.declined) / stats.data.guests_total,
                )}
                hint="Confirmados + recusas sobre o total"
              />
            </div>
          </section>

          <section aria-labelledby="money-heading">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id="money-heading" className="text-2xl">Presentes e recebimentos</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total efetivamente recebido"
                value={formatCents(stats.data.received_cents)}
                hint={`${stats.data.payments_paid} pagamentos confirmados`}
                tone="olive"
              />
              <StatCard
                label="Presentes pagos"
                value={String(stats.data.gifts_paid)}
                hint={`${stats.data.gifts_total} presentes no catálogo`}
              />
              <StatCard
                label="Em revisão manual"
                value={formatCents(stats.data.manual_review_cents)}
                hint={`${stats.data.manual_review_count} lançamentos — não contam como receita`}
                tone="gold"
              />
              <StatCard
                label="Pendentes"
                value={formatCents(stats.data.pending_cents)}
                hint={`${stats.data.pending_count} cobranças — não contam como receita`}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
