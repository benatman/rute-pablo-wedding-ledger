import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./admin-middleware";

/**
 * Registra apenas um evento interno de simulação.
 * Não cria linha em payments, não chama a InfinitePay e não altera gifts.
 */
export const createPaymentSimulation = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input) => z.object({ giftId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: gift, error: giftError } = await supabaseAdmin
      .from("gifts")
      .select("id, name, price_cents, is_available")
      .eq("id", data.giftId)
      .maybeSingle();

    if (giftError) throw new Error("Não foi possível consultar o presente.");
    if (!gift || !gift.is_available) throw new Error("Presente não encontrado ou indisponível.");

    const simulationId = crypto.randomUUID();
    const orderNsu = `SIM-RP-${simulationId}`;
    const { data: event, error } = await supabaseAdmin
      .from("payment_events")
      .insert({
        provider: "internal_test",
        event_type: "simulation",
        order_nsu: orderNsu,
        dedupe_key: `simulation:${simulationId}`,
        payload: {
          mode: "simulation_only",
          simulation_id: simulationId,
          gift_id: gift.id,
          gift_name: gift.name,
          gift_price_cents: gift.price_cents,
          currency: "BRL",
          real_charge_created: false,
          payment_record_created: false,
        },
        verified: false,
        outcome: "simulation_only",
        payment_id: null,
      })
      .select("id, order_nsu, received_at")
      .single();

    if (error || !event) throw new Error("Não foi possível registrar a simulação.");
    return {
      id: event.id,
      orderNsu: event.order_nsu,
      receivedAt: event.received_at,
      giftName: gift.name,
      amountCents: gift.price_cents,
    };
  });
