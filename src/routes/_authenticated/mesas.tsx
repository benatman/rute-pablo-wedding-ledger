import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, Users } from "lucide-react";

import { ErrorBlock, LoadingBlock, PageHeader, StatCard } from "@/components/panel/ui";
import { guestCategory, guestTable } from "@/lib/domain";
import { guestsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/mesas")({
  head: () => ({ meta: [{ title: "Mesas e setores — Painel dos Noivos" }] }),
  component: SeatingPage,
});

function SeatingPage() {
  const query = useQuery(guestsQuery);
  const guests = query.data ?? [];

  const tables = useMemo(() => {
    const grouped = new Map<string, typeof guests>();
    for (const guest of guests) {
      const label = guestTable(guest) ?? "Sem mesa definida";
      grouped.set(label, [...(grouped.get(label) ?? []), guest]);
    }
    return [...grouped.entries()].sort((a, b) =>
      a[0].localeCompare(b[0], "pt-BR", { numeric: true }),
    );
  }, [guests]);

  const sectors = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const guest of guests) {
      const label = guestCategory(guest) ?? "Sem setor definido";
      grouped.set(label, (grouped.get(label) ?? 0) + 1);
    }
    return [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [guests]);

  return (
    <>
      <PageHeader
        eyebrow="Workspace · Organização"
        title="Setorização de mesas"
        description="Visualização dos convidados agrupados pelas mesas e setores já registrados. Esta tela não altera a distribuição cadastrada."
      />
      {query.isPending ? (
        <LoadingBlock />
      ) : query.isError ? (
        <ErrorBlock error={query.error} />
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="Convidados" value={String(guests.length)} hint="Base atual cadastrada" />
            <StatCard label="Mesas identificadas" value={String(tables.filter(([name]) => name !== "Sem mesa definida").length)} hint="Mesas com convidados atribuídos" />
            <StatCard label="Setores identificados" value={String(sectors.filter(([name]) => name !== "Sem setor definido").length)} hint="Categorias presentes na lista" />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><LayoutGrid size={19} /> Distribuição por mesa</h2>
              {tables.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum convidado cadastrado.</p> : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {tables.map(([name, members]) => (
                    <article key={name} className="rounded-lg border border-border bg-background p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold">{name}</h3>
                        <span className="text-xs text-muted-foreground">{members.length} pessoas</span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">{members.map((g) => g.full_name).join(" · ")}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><Users size={19} /> Distribuição por setor</h2>
              {sectors.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum setor cadastrado.</p> : (
                <div className="grid gap-3">
                  {sectors.map(([name, count]) => (
                    <div key={name} className="rounded-lg border border-border bg-background p-4">
                      <div className="flex justify-between gap-3"><span className="font-medium">{name}</span><span className="text-sm text-muted-foreground">{count} convidados</span></div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${guests.length ? (count / guests.length) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
