import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./admin-middleware";

export const getInfinitePayStatus = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { getInfinitePayConfig } = await import("./infinitepay.server");
    const config = getInfinitePayConfig();
    // Somente indicadores: nenhum valor de segredo sai do servidor.
    return {
      state: config.state,
      hasHandle: config.handle !== null,
      hasApiKey: config.apiKey !== null,
      enabled: config.enabled,
      hasSiteSecret: config.siteSecret !== null,
    };
  });

export const testInfinitePayConnection = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { getInfinitePayConfig, paymentCheck } = await import("./infinitepay.server");
    if (!getInfinitePayConfig().handle) {
      return { ok: false, message: "Aguardando credenciais: INFINITEPAY_HANDLE não configurado." };
    }
    // Consulta somente leitura com um pedido inexistente: não cria cobrança.
    const probe = await paymentCheck({
      orderNsu: "diagnostico-painel",
      transactionNsu: "00000000-0000-0000-0000-000000000000",
      slug: "diagnostico",
    });
    if (probe.httpStatus === 0) {
      return { ok: false, message: "Não foi possível alcançar a API da InfinitePay." };
    }
    return {
      ok: probe.httpStatus < 500,
      message: `A API da InfinitePay respondeu (HTTP ${probe.httpStatus}). Nenhuma cobrança foi criada.`,
    };
  });

export const verifyPaymentWithProvider = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d) =>
    z
      .object({
        orderNsu: z.string().trim().min(1).max(120),
        transactionNsu: z.string().trim().min(1).max(120),
        slug: z.string().trim().min(1).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getInfinitePayConfig, processProviderEvent } = await import("./infinitepay.server");
    if (!getInfinitePayConfig().handle) {
      return { ok: false, outcome: "not_configured", reason: "Aguardando credenciais da InfinitePay." };
    }
    const result = await processProviderEvent({
      type: "paid",
      orderNsu: data.orderNsu,
      transactionNsu: data.transactionNsu,
      slug: data.slug,
      receiptUrl: null,
      captureMethod: null,
      installments: null,
      payload: { source: "manual_check" },
      source: "manual_check",
    });
    return { ok: result.outcome === "applied_paid", outcome: result.outcome, reason: result.reason };
  });
