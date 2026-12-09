import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, PackageCheck, Search, RefreshCw, LockKeyhole, CheckCircle2, Clock3, RotateCcw, Ban } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, StatCard } from "@/components/panel/ui";
import { formatCents, formatDateTime } from "@/lib/format";
import { giftCategoriesQuery, giftsQuery, paymentsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/presentes")({ component: GiftsPage });

const PUBLIC_CATALOG_IDS = new Set(["public-site-current-card-1", "public-site-v34-49"]);
const isPublicCatalogGift = (externalId: string | null) =>
  Boolean(externalId && (externalId.startsWith("site-index-") || PUBLIC_CATALOG_IDS.has(externalId)));

function GiftsPage() {
  const queryClient = useQueryClient();
  const giftsQueryResult = useQuery({ ...giftsQuery, refetchInterval: 15000 });
  const categoriesQueryResult = useQuery(giftCategoriesQuery);
  const paymentsQueryResult = useQuery({ ...paymentsQuery, refetchInterval: 10000 });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [showAll, setShowAll] = useState(true);

  const catalog = useMemo(
    () => (giftsQueryResult.data ?? []).filter((gift) => isPublicCatalogGift(gift.external_id)),
    [giftsQueryResult.data],
  );

  const paymentTotals = useMemo(() => {
    const totals = new Map<string, { paid: number; pending: number; reservations: typeof paymentsQueryResult.data }>();
    for (const payment of paymentsQueryResult.data ?? []) {
      if (!payment.gift_id) continue;
      const current = totals.get(payment.gift_id) ?? { paid: 0, pending: 0, reservations: [] };
      if (payment.status === "paid") current.paid += payment.paid_amount_cents ?? payment.amount_cents;
      if (payment.status === "pending" && (!payment.expires_at || new Date(payment.expires_at).getTime() > Date.now())) {
        current.pending += payment.amount_cents;
        current.reservations = [...(current.reservations ?? []), payment];
      }
      totals.set(payment.gift_id, current);
    }
    return totals;
  }, [paymentsQueryResult.data]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["gifts"] }),
      queryClient.invalidateQueries({ queryKey: ["gift_categories"] }),
      queryClient.invalidateQueries({ queryKey: ["payments"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
    ]);
  };

  const availabilityMutation = useMutation({
    mutationFn: async ({ giftId, available }: { giftId: string; available: boolean }) => {
      const { error } = await supabase.from("gifts").update({ is_available: available }).eq("id", giftId);
      if (error) throw error;
    },
    onSuccess: async () => { await refresh(); toast.success("Disponibilidade atualizada no catálogo."); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o presente."),
  });

  const reserveMutation = useMutation({
    mutationFn: async ({ giftId, amountCents, payerName }: { giftId: string; amountCents: number; payerName: string }) => {
      const { error } = await supabase.from("payments").insert({
        status: "pending",
        method: "manual",
        origin: "manual",
        amount_cents: amountCents,
        gift_id: giftId,
        payer_name: payerName,
        order_nsu: `rp-admin-reservation-${crypto.randomUUID()}`,
        notes: `RESERVA ADMINISTRATIVA — ${payerName}. Bloqueio manual até liberação pelo painel.`,
        expires_at: null,
        is_test: false,
      });
      if (error) throw error;
    },
    onSuccess: async () => { await refresh(); toast.success("Presente reservado. O checkout público ficará bloqueado."); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível reservar o presente."),
  });

  const releaseMutation = useMutation({
    mutationFn: async (giftId: string) => {
      const reservations = (paymentsQueryResult.data ?? []).filter(
        (payment) => payment.gift_id === giftId && payment.status === "pending" && payment.notes?.startsWith("RESERVA ADMINISTRATIVA"),
      );
      if (reservations.length === 0) throw new Error("Não existe reserva administrativa ativa para este presente.");
      const ids = reservations.map((payment) => payment.id);
      const { error } = await supabase.from("payments").update({
        status: "canceled",
        notes: "RESERVA ADMINISTRATIVA LIBERADA PELO PAINEL",
      }).in("id", ids).eq("status", "pending");
      if (error) throw error;
      const { error: giftError } = await supabase.from("gifts").update({ is_available: true }).eq("id", giftId);
      if (giftError) throw giftError;
    },
    onSuccess: async () => { await refresh(); toast.success("Reserva liberada e presente disponibilizado novamente."); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível liberar a reserva."),
  });

  const rows = catalog.map((gift) => {
    const totals = paymentTotals.get(gift.id) ?? { paid: 0, pending: 0, reservations: [] };
    const remaining = Math.max(0, gift.price_cents - totals.paid - totals.pending);
    const sold = totals.paid >= gift.price_cents;
    const reserved = !sold && remaining === 0 && totals.pending > 0;
    const adminReservation = (totals.reservations ?? []).some((payment) => payment.notes?.startsWith("RESERVA ADMINISTRATIVA"));
    const checkoutReservation = !adminReservation && totals.pending > 0 && !sold;
    const status = sold ? "sold" : reserved ? "reserved" : !gift.is_available ? "hidden" : "available";
    return { gift, totals, remaining, sold, reserved, adminReservation, checkoutReservation, status };
  });

  const visibleRows = rows.filter((row) => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    const categoryName = categoriesQueryResult.data?.find((item) => item.id === row.gift.category_id)?.name ?? "";
    const matchesCategory = category === "all" || row.gift.category_id === category;
    const matchesSearch = !term || row.gift.name.toLocaleLowerCase("pt-BR").includes(term) ||
      (row.gift.description ?? "").toLocaleLowerCase("pt-BR").includes(term) ||
      categoryName.toLocaleLowerCase("pt-BR").includes(term);
    return matchesCategory && matchesSearch && (showAll || row.status === "available");
  });

  const availableCount = rows.filter((row) => row.status === "available").length;
  const reservedCount = rows.filter((row) => row.status === "reserved" || row.status === "hidden" && row.adminReservation).length;
  const soldCount = rows.filter((row) => row.sold).length;

  const reserveGift = (row: (typeof rows)[number]) => {
    const payerName = window.prompt("Nome de quem ficará com a reserva:");
    if (!payerName?.trim()) return;
    if (!window.confirm(`Reservar “${row.gift.name}” para ${payerName.trim()} pelo saldo de ${formatCents(row.remaining)}? O presente ficará bloqueado para novas compras.`)) return;
    reserveMutation.mutate({ giftId: row.gift.id, amountCents: row.remaining, payerName: payerName.trim().slice(0, 160) });
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace · Catálogo sincronizado"
        title="Lista de presentes"
        description="Controle o catálogo publicado, reservas e disponibilidade. As alterações são gravadas no Supabase e consultadas pelo site dos convidados."
        actions={<Button variant="outline" onClick={() => void refresh()} disabled={giftsQueryResult.isFetching || paymentsQueryResult.isFetching}><RefreshCw className="mr-2 size-4"/>Atualizar</Button>}
      />

      {giftsQueryResult.isPending || categoriesQueryResult.isPending || paymentsQueryResult.isPending ? (
        <LoadingBlock label="Consultando catálogo, reservas e pagamentos…" />
      ) : giftsQueryResult.isError ? <ErrorBlock error={giftsQueryResult.error}/> :
        categoriesQueryResult.isError ? <ErrorBlock error={categoriesQueryResult.error}/> :
        paymentsQueryResult.isError ? <ErrorBlock error={paymentsQueryResult.error}/> : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Presentes no site" value={String(catalog.length)} hint="Itens vinculados ao catálogo público"/>
            <StatCard label="Disponíveis" value={String(availableCount)} hint="Podem receber novas compras"/>
            <StatCard label="Reservados" value={String(reservedCount)} hint="Bloqueios ativos no checkout"/>
            <StatCard label="Comprados" value={String(soldCount)} hint="Pagamento integral confirmado"/>
          </div>

          <div className="mb-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar presente…" aria-label="Buscar presentes" className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"/>
            </label>
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtrar por categoria" className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="all">Todas as categorias</option>
              {categoriesQueryResult.data.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <Button variant={showAll ? "default" : "outline"} onClick={() => setShowAll(!showAll)}>{showAll ? "Exibindo todos" : "Somente disponíveis"}</Button>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{visibleRows.length} de {catalog.length} presentes vinculados ao site</span>
            <span>Atualização automática a cada 10–15 segundos</span>
          </div>

          {catalog.length === 0 ? <EmptyState title="Catálogo não localizado">Nenhum presente do site foi identificado pelos identificadores oficiais. Nenhum dado foi alterado.</EmptyState> :
            visibleRows.length === 0 ? <EmptyState title="Nenhum resultado encontrado">Altere a busca ou o filtro de disponibilidade.</EmptyState> :
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleRows.map(({ gift, totals, remaining, sold, reserved, adminReservation, checkoutReservation, status }) => {
                const giftCategory = categoriesQueryResult.data.find((item) => item.id === gift.category_id);
                const busy = availabilityMutation.isPending || reserveMutation.isPending || releaseMutation.isPending;
                const label = sold ? "Comprado" : reserved ? "Reservado" : !gift.is_available ? "Esgotado / oculto" : "Disponível";
                const badgeClass = sold ? "bg-emerald-500/10 text-emerald-700" : reserved ? "bg-amber-500/10 text-amber-700" : !gift.is_available ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary";
                return (
                  <article key={gift.id} className="future-card overflow-hidden rounded-[22px] border border-border/70 bg-card">
                    {gift.image_url ? <img src={gift.image_url} alt={gift.name} loading="lazy" className="h-44 w-full object-cover"/> : <div className="grid h-36 place-items-center bg-gold-soft/50"><Gift size={36} className="text-gold"/></div>}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-semibold text-foreground">{gift.name}</h2>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-medium ${badgeClass}`}>{label}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{giftCategory?.name ?? "Sem categoria"}</p>
                      <p className="mt-3 font-serif text-2xl text-foreground">{formatCents(gift.price_cents)}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-muted/50 p-2"><span className="block text-muted-foreground">Pago</span><strong>{formatCents(totals.paid)}</strong></div>
                        <div className="rounded-xl bg-muted/50 p-2"><span className="block text-muted-foreground">Saldo</span><strong>{formatCents(remaining)}</strong></div>
                      </div>
                      {gift.description && <p className="mt-2 text-xs leading-5 text-muted-foreground">{gift.description}</p>}
                      {checkoutReservation && <p className="mt-3 flex items-center gap-1 text-xs text-amber-700"><Clock3 size={13}/>Checkout pendente: {formatCents(totals.pending)} reservados temporariamente</p>}
                      {adminReservation && <p className="mt-3 flex items-center gap-1 text-xs text-amber-700"><LockKeyhole size={13}/>Reserva administrativa ativa</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        {status === "available" && remaining > 0 && <Button size="sm" onClick={() => reserveGift({ gift, remaining } as (typeof rows)[number])} disabled={busy}><LockKeyhole className="mr-1 size-3.5"/>Reservar</Button>}
                        {adminReservation && <Button size="sm" variant="outline" onClick={() => releaseMutation.mutate(gift.id)} disabled={busy}><RotateCcw className="mr-1 size-3.5"/>Liberar reserva</Button>}
                        {status === "available" && <Button size="sm" variant="outline" onClick={() => { if(window.confirm(`Marcar “${gift.name}” como esgotado e impedir novas compras?`)) availabilityMutation.mutate({giftId:gift.id,available:false}); }} disabled={busy}><Ban className="mr-1 size-3.5"/>Esgotar</Button>}
                        {status === "hidden" && !adminReservation && !sold && <Button size="sm" variant="outline" onClick={() => { if(window.confirm(`Disponibilizar “${gift.name}” novamente no site?`)) availabilityMutation.mutate({giftId:gift.id,available:true}); }} disabled={busy}><PackageCheck className="mr-1 size-3.5"/>Disponibilizar</Button>}
                        {sold && <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700"><CheckCircle2 size={14}/>Compra confirmada</span>}
                      </div>
                      <p className="mt-3 text-[10px] text-muted-foreground">Atualizado: {formatDateTime(gift.updated_at)}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          }
        </>
      )}
    </>
  );
}
