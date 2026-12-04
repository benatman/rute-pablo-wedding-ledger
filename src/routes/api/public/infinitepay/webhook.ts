import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { normalizeEventType } from "@/lib/infinitepay-logic";
import type { Json } from "@/integrations/supabase/types";

const optionalText = z.string().trim().min(1).max(500).nullish();
const payloadSchema = z.looseObject({
  order_nsu: z.string().trim().min(1).max(120),
  transaction_nsu: optionalText,
  invoice_slug: optionalText,
  slug: optionalText,
  receipt_url: optionalText,
  capture_method: optionalText,
  installments: z.number().int().positive().max(48).nullish(),
  status: optionalText,
  event: optionalText,
  type: optionalText,
});

// Webhook da InfinitePay. O provedor não assina os eventos, então o corpo nunca é confiável por si só:
// cada evento é conferido com POST /payment_check e com o pedido do ledger antes de qualquer alteração.
export const Route = createFileRoute("/api/public/infinitepay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const text = await request.text();
        if (text.length > 20_000) return Response.json({ error: "payload_too_large" }, { status: 413 });
        let json: unknown;
        try {
          json = JSON.parse(text);
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        const parsed = payloadSchema.safeParse(json);
        if (!parsed.success) return Response.json({ error: "invalid_payload" }, { status: 400 });
        const p = parsed.data;
        const transactionNsu = p.transaction_nsu ?? null;
        const slug = p.invoice_slug ?? p.slug ?? null;
        const type = normalizeEventType(p.status ?? p.event ?? p.type, transactionNsu !== null);

        try {
          const { processProviderEvent } = await import("@/lib/infinitepay.server");
          const result = await processProviderEvent({
            type,
            orderNsu: p.order_nsu,
            transactionNsu,
            slug,
            receiptUrl: p.receipt_url?.startsWith("https://") ? p.receipt_url : null,
            captureMethod: p.capture_method ?? null,
            installments: p.installments ?? null,
            payload: json as Json,
            source: "webhook",
          });
          // A resposta não revela dados do pedido.
          return Response.json({ received: result.http === 200 }, { status: result.http });
        } catch (error) {
          console.error("InfinitePay webhook failed", error);
          return Response.json({ error: "temporary_failure" }, { status: 500 });
        }
      },
    },
  },
});
