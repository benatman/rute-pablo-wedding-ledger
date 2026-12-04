import { timingSafeEqual } from "node:crypto";

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const optionalText = (max: number) => z.string().trim().min(1).max(max).nullish();
const bodySchema = z.object({
  amount_cents: z.number().int().positive().max(10_000_000),
  gift_id: z.uuid().nullish(),
  payer_name: z.string().trim().min(1).max(160),
  payer_email: z.email().max(255).nullish(),
  payer_phone: optionalText(40),
  message: optionalText(1000),
  idempotency_key: z.string().trim().min(8).max(120),
  redirect_url: z.url().max(500).nullish(),
});

function secretsMatch(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Chamado pelo servidor do site público (numa etapa posterior) para gerar um checkout.
// Exige o segredo compartilhado PUBLIC_SITE_SHARED_SECRET; sem ele configurado, fica desligado.
export const Route = createFileRoute("/api/public/infinitepay/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { getInfinitePayConfig, createCheckout } = await import("@/lib/infinitepay.server");
        const config = getInfinitePayConfig();
        if (!config.siteSecret || config.state !== "active") {
          return Response.json({ error: "awaiting_credentials" }, { status: 503 });
        }
        const given = request.headers.get("x-panel-secret") ?? "";
        if (!secretsMatch(given, config.siteSecret)) {
          return Response.json({ error: "unauthorized" }, { status: 401 });
        }
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "invalid_payload" }, { status: 400 });
        const b = parsed.data;
        if (b.redirect_url && !b.redirect_url.startsWith("https://")) {
          return Response.json({ error: "invalid_redirect" }, { status: 400 });
        }

        try {
          const result = await createCheckout({
            amountCents: b.amount_cents,
            giftId: b.gift_id ?? null,
            payerName: b.payer_name,
            payerEmail: b.payer_email ?? null,
            payerPhone: b.payer_phone ?? null,
            message: b.message ?? null,
            idempotencyKey: b.idempotency_key,
            redirectUrl: b.redirect_url ?? null,
            webhookUrl: new URL("/api/public/infinitepay/webhook", request.url).toString(),
          });
          if (!result.ok) return Response.json({ error: result.error }, { status: result.http });
          return Response.json({ order_nsu: result.orderNsu, checkout_url: result.checkoutUrl });
        } catch (error) {
          console.error("Checkout creation failed", error);
          return Response.json({ error: "temporary_failure" }, { status: 500 });
        }
      },
    },
  },
});
