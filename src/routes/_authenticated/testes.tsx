import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { ErrorBlock, LoadingBlock, PageHeader } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createPaymentSimulation } from "@/lib/payment-simulation.functions";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/testes")({
  head: () => ({ meta: [{ title: "Testes de pagamento — Painel dos Noivos" }] }),
  component: PaymentTestsPage,
});

type SimulationPayload = {
  gift_name?: string;
  gift_price_cents?: number;
  real_charge_created?: boolean;
};

function payloadOf(value: Json): SimulationPayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as unknown as SimulationPayload;
}

function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

function PaymentTestsPage() {
  const queryClient = useQueryClient();
  const gifts = useQuery({
    queryKey: ["simulation-gifts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gifts")
        .select("id, name, price_cents, is_available")
        .eq("is_available", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });
  const simulations = useQuery({
    queryKey: ["payment-simulations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_events")
        .select("id, order_nsu, payload, outcome, received_at")
        .eq("provider", "internal_test")
        .eq("outcome", "simulation_only")
        .order("received_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
  const mutation = useMutation({
    mutationFn: (giftId: string) => createPaymentSimulation({ data: { giftId } }),
    onSuccess: async (result) => {
      toast.success(`Simulação registrada: ${result.giftName}`);
      await queryClient.invalidateQueries({ queryKey: ["payment-simulations"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
    },
    onError: (error) => toast.error(error.message || "Não foi possível simular a compra."),
  });

  return (
    <>
      <PageHeader
        eyebrow="Ambiente controlado"
        title="Testes de pagamento"
        description="Simule a seleção de um presente e confira o valor registrado no histórico. Esta ferramenta não cria cobrança, não chama a InfinitePay e não registra receita."
      />
      <section className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Modo de teste — sem movimentação financeira.</strong>
        <p className="mt-1">Cada simulação grava somente um evento identificado como TESTE. Nenhum registro é criado na tabela financeira de pagamentos.</p>
      </section>

      <section className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-xl font-semibold">Simular compra de presente</h2>
        <p className="mt-1 text-sm text-muted-foreground">Escolha um item do catálogo. O valor é consultado diretamente no banco de dados.</p>
        {gifts.isPending ? <LoadingBlock /> : gifts.isError ? <ErrorBlock error={gifts.error} /> : (
          <div className="mt-4 divide-y divide-border">
            {gifts.data.map((gift) => (
              <div key={gift.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{gift.name}</p>
                  <p className="text-sm text-muted-foreground">{formatBRL(gift.price_cents)}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate(gift.id)}
                >
                  {mutation.isPending ? "Registrando…" : "Simular compra"}
                </Button>
              </div>
            ))}
            {gifts.data.length === 0 ? <p className="py-4 text-sm text-muted-foreground">Não há presentes disponíveis.</p> : null}
          </div>
        )}
      </section>

      <section className="mt-8 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Histórico de simulações</h2>
            <p className="text-sm text-muted-foreground">Últimos 50 testes registrados, separados do financeiro.</p>
          </div>
          <Button type="button" variant="outline" onClick={() => void simulations.refetch()}>Atualizar</Button>
        </div>
        {simulations.isPending ? <LoadingBlock /> : simulations.isError ? <ErrorBlock error={simulations.error} /> : (
          <div className="mt-4 divide-y divide-border">
            {simulations.data.map((event) => {
              const payload = payloadOf(event.payload);
              const cents = payload.gift_price_cents ?? 0;
              return (
                <div key={event.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="mr-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">TESTE</span>
                    <span className="font-medium">{payload.gift_name ?? "Presente"}</span>
                    <p className="mt-1 text-xs text-muted-foreground">{event.order_nsu} · {new Date(event.received_at).toLocaleString("pt-BR")}</p>
                  </div>
                  <strong className="tabular-nums">{formatBRL(cents)}</strong>
                </div>
              );
            })}
            {simulations.data.length === 0 ? <p className="py-4 text-sm text-muted-foreground">Nenhuma simulação realizada ainda.</p> : null}
          </div>
        )}
      </section>
    </>
  );
}
