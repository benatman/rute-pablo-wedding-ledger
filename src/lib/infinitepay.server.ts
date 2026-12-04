import type { Json } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  decidePaymentUpdate,
  eventDedupeKey,
  type CheckResult,
  type ProviderEventType,
} from "./infinitepay-logic";

const API_BASE = "https://api.infinitepay.io/invoices/public/checkout";
const FINAL_OUTCOMES = new Set([
  "applied_paid",
  "applied_canceled",
  "applied_failed",
  "sent_to_review",
  "duplicate",
  "ignored",
]);

export type InfinitePayState = "awaiting_credentials" | "configured_disabled" | "active";

export function getInfinitePayConfig() {
  const handle = process.env["INFINITEPAY_HANDLE"]?.trim() || null;
  const apiKey = process.env["INFINITEPAY_API_KEY"]?.trim() || null;
  const enabled = process.env["INFINITEPAY_ENABLED"]?.trim().toLowerCase() === "true";
  const siteSecret = process.env["PUBLIC_SITE_SHARED_SECRET"]?.trim() || null;
  const state: InfinitePayState = !handle
    ? "awaiting_credentials"
    : enabled
      ? "active"
      : "configured_disabled";
  return { handle, apiKey, enabled, siteSecret, state };
}

function providerHeaders(apiKey: string | null): Record<string, string> {
  return {
    "content-type": "application/json",
    accept: "application/json",
    ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
  };
}

function toInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

/** POST /payment_check: única fonte de verdade para marcar um pedido como pago. */
export async function paymentCheck(input: {
  orderNsu: string;
  transactionNsu: string;
  slug: string;
}): Promise<{ httpStatus: number; result: CheckResult | null; raw: Json }> {
  const { handle, apiKey } = getInfinitePayConfig();
  if (!handle) return { httpStatus: 0, result: null, raw: { error: "not_configured" } };
  try {
    const res = await fetch(`${API_BASE}/payment_check`, {
      method: "POST",
      headers: providerHeaders(apiKey),
      body: JSON.stringify({
        handle,
        order_nsu: input.orderNsu,
        transaction_nsu: input.transactionNsu,
        slug: input.slug,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok || !body || body["success"] !== true) {
      return { httpStatus: res.status, result: null, raw: (body ?? null) as Json };
    }
    return {
      httpStatus: res.status,
      result: {
        paid: body["paid"] === true,
        amountCents: toInt(body["amount"]),
        paidAmountCents: toInt(body["paid_amount"]),
      },
      raw: body as Json,
    };
  } catch (error) {
    console.error("InfinitePay payment_check failed", error);
    return { httpStatus: 0, result: null, raw: { error: "network_error" } };
  }
}

export type ProviderEventInput = {
  type: ProviderEventType;
  orderNsu: string;
  transactionNsu: string | null;
  slug: string | null;
  receiptUrl: string | null;
  captureMethod: string | null;
  installments: number | null;
  payload: Json;
  source: "webhook" | "manual_check";
};

export type ProviderEventResult = {
  http: number;
  outcome: string;
  reason: string;
};

/**
 * Processa um evento da InfinitePay (webhook ou conferência manual) de forma idempotente:
 * localiza o pedido, valida com payment_check, confere o valor e só então altera o ledger.
 */
export async function processProviderEvent(input: ProviderEventInput): Promise<ProviderEventResult> {
  const { data: payment, error: findError } = await supabaseAdmin
    .from("payments")
    .select("id, status, amount_cents, transaction_nsu")
    .eq("order_nsu", input.orderNsu)
    .maybeSingle();
  if (findError) throw findError;
  if (!payment) return { http: 404, outcome: "unknown_order", reason: "Pedido não encontrado" };

  const dedupeKey = eventDedupeKey(input.type, input.orderNsu, input.transactionNsu);
  const { data: previous, error: prevError } = await supabaseAdmin
    .from("payment_events")
    .select("id, outcome")
    .eq("dedupe_key", dedupeKey)
    .maybeSingle();
  if (prevError) throw prevError;
  if (previous && FINAL_OUTCOMES.has(previous.outcome) && input.source === "webhook") {
    return { http: 200, outcome: "duplicate", reason: "Evento já processado" };
  }

  const config = getInfinitePayConfig();
  let check: Awaited<ReturnType<typeof paymentCheck>> | null = null;
  if (config.handle && input.transactionNsu && input.slug) {
    check = await paymentCheck({
      orderNsu: input.orderNsu,
      transactionNsu: input.transactionNsu,
      slug: input.slug,
    });
  }

  const decision = !config.handle
    ? ({ nextStatus: null, outcome: "unverified", reason: "Aguardando credenciais da InfinitePay" } as const)
    : decidePaymentUpdate(
        payment,
        { type: input.type, transactionNsu: input.transactionNsu },
        check?.result ?? null,
      );

  let outcome: string = decision.outcome;
  if (decision.nextStatus) {
    const method =
      input.captureMethod === "pix" ? "pix" : input.captureMethod ? "card" : undefined;
    const { data: updated, error: updateError } = await supabaseAdmin
      .from("payments")
      .update({
        status: decision.nextStatus,
        ...(input.transactionNsu ? { transaction_nsu: input.transactionNsu } : {}),
        ...(input.slug ? { invoice_slug: input.slug } : {}),
        ...(input.receiptUrl ? { receipt_url: input.receiptUrl } : {}),
        ...(input.captureMethod ? { capture_method: input.captureMethod } : {}),
        ...(input.installments ? { installments: input.installments } : {}),
        ...(method && decision.nextStatus === "paid" ? { method } : {}),
        ...(decision.nextStatus === "paid" && check?.result?.paidAmountCents != null
          ? { paid_amount_cents: check.result.paidAmountCents }
          : {}),
        ...(decision.nextStatus === "manual_review" ? { review_notes: decision.reason } : {}),
      })
      .eq("id", payment.id)
      // Só aplica se o status ainda for o que foi lido: entregas simultâneas não duplicam o efeito.
      .eq("status", payment.status)
      .select("id");
    if (updateError) {
      // 23505: transaction_nsu já usado em outro pedido.
      if (updateError.code === "23505") outcome = "ignored";
      else throw updateError;
    } else if (!updated || updated.length === 0) {
      outcome = "duplicate";
    }
  }

  const eventRow = {
    event_type: `${input.source}:${input.type}`,
    order_nsu: input.orderNsu,
    transaction_nsu: input.transactionNsu,
    invoice_slug: input.slug,
    dedupe_key: dedupeKey,
    payload: input.payload ?? {},
    verified: check?.result != null,
    verification: check ? ({ http_status: check.httpStatus, response: check.raw } as Json) : null,
    outcome,
    payment_id: payment.id,
    received_at: new Date().toISOString(),
  };
  const { error: eventError } = await supabaseAdmin
    .from("payment_events")
    .upsert(eventRow, { onConflict: "dedupe_key" });
  if (eventError) throw eventError;

  // Sem validação possível, pede nova entrega ao provedor.
  const http = outcome === "unverified" ? 503 : 200;
  return { http, outcome, reason: decision.reason };
}

export type CheckoutRequest = {
  amountCents: number;
  giftId: string | null;
  payerName: string;
  payerEmail: string | null;
  payerPhone: string | null;
  message: string | null;
  idempotencyKey: string;
  redirectUrl: string | null;
  webhookUrl: string;
};

export type CheckoutResult =
  | { ok: true; orderNsu: string; checkoutUrl: string; reused: boolean }
  | { ok: false; http: number; error: string };

/** Cria o pedido pendente no ledger e o link de checkout na InfinitePay. Só funciona com a integração ativa. */
export async function createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
  const config = getInfinitePayConfig();
  if (config.state !== "active" || !config.handle) {
    return { ok: false, http: 503, error: "Integração InfinitePay aguardando credenciais" };
  }

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("payments")
    .select("order_nsu, checkout_url, status")
    .eq("idempotency_key", req.idempotencyKey)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) {
    return existing.checkout_url
      ? { ok: true, orderNsu: existing.order_nsu, checkoutUrl: existing.checkout_url, reused: true }
      : { ok: false, http: 409, error: "Pedido já registrado sem link de checkout" };
  }

  let description = "Presente de casamento — Rute & Pablo";
  if (req.giftId) {
    const { data: gift, error: giftError } = await supabaseAdmin
      .from("gifts")
      .select("name, price_cents, is_available, allow_partial")
      .eq("id", req.giftId)
      .maybeSingle();
    if (giftError) throw giftError;
    if (!gift || !gift.is_available) return { ok: false, http: 404, error: "Presente indisponível" };
    if (req.amountCents > gift.price_cents) {
      return { ok: false, http: 422, error: "Valor acima do preço do presente" };
    }
    if (!gift.allow_partial && req.amountCents !== gift.price_cents) {
      return { ok: false, http: 422, error: "Este presente não aceita contribuição parcial" };
    }
    description = gift.name;
  }

  const orderNsu = `RP-${crypto.randomUUID()}`;
  const { data: created, error: insertError } = await supabaseAdmin
    .from("payments")
    .insert({
      status: "pending",
      method: "card",
      origin: "infinitepay_checkout",
      amount_cents: req.amountCents,
      payer_name: req.payerName,
      payer_email: req.payerEmail,
      payer_phone: req.payerPhone,
      message: req.message,
      gift_id: req.giftId,
      order_nsu: orderNsu,
      idempotency_key: req.idempotencyKey,
    })
    .select("id")
    .single();
  if (insertError) {
    if (insertError.code === "23505") return { ok: false, http: 409, error: "Pedido duplicado" };
    throw insertError;
  }

  let checkoutUrl: string | null = null;
  try {
    const res = await fetch(`${API_BASE}/links`, {
      method: "POST",
      headers: providerHeaders(config.apiKey),
      body: JSON.stringify({
        handle: config.handle,
        order_nsu: orderNsu,
        items: [{ quantity: 1, price: req.amountCents, description }],
        webhook_url: req.webhookUrl,
        ...(req.redirectUrl ? { redirect_url: req.redirectUrl } : {}),
        customer: {
          name: req.payerName,
          ...(req.payerEmail ? { email: req.payerEmail } : {}),
          ...(req.payerPhone ? { phone_number: req.payerPhone } : {}),
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    const url = body?.["url"];
    if (res.ok && typeof url === "string" && url.startsWith("https://")) checkoutUrl = url;
    else console.error("InfinitePay checkout link refused", res.status);
  } catch (error) {
    console.error("InfinitePay checkout link failed", error);
  }

  if (!checkoutUrl) {
    await supabaseAdmin
      .from("payments")
      .update({ status: "failed", notes: "Falha ao gerar link de checkout na InfinitePay" })
      .eq("id", created.id)
      .eq("status", "pending");
    return { ok: false, http: 502, error: "Não foi possível gerar o checkout" };
  }

  const { error: urlError } = await supabaseAdmin
    .from("payments")
    .update({ checkout_url: checkoutUrl })
    .eq("id", created.id);
  if (urlError) throw urlError;
  return { ok: true, orderNsu, checkoutUrl, reused: false };
}
