import type { PaymentStatus } from "./domain";

export type ProviderEventType = "paid" | "canceled" | "refunded" | "failed" | "unknown";

/** Normaliza o tipo de evento recebido da InfinitePay. Sem campo de status, o webhook padrão indica pagamento aprovado. */
export function normalizeEventType(raw: unknown, hasTransaction: boolean): ProviderEventType {
  if (typeof raw !== "string" || raw.trim() === "") return hasTransaction ? "paid" : "unknown";
  const v = raw.trim().toLowerCase();
  if (["paid", "settled", "approved", "payment_approved", "payment_paid"].includes(v)) return "paid";
  if (["canceled", "cancelled", "payment_canceled"].includes(v)) return "canceled";
  if (["refunded", "refund", "payment_refunded"].includes(v)) return "refunded";
  if (["payment_failed", "failed", "declined"].includes(v)) return "failed";
  return "unknown";
}

export function eventDedupeKey(
  type: ProviderEventType,
  orderNsu: string,
  transactionNsu: string | null,
): string {
  return `infinitepay:${type}:${orderNsu}:${transactionNsu ?? "-"}`;
}

export type LedgerSnapshot = {
  status: PaymentStatus;
  amount_cents: number;
  transaction_nsu: string | null;
};

/** Resposta do POST /payment_check já interpretada. null = não foi possível consultar. */
export type CheckResult = { paid: boolean; amountCents: number | null; paidAmountCents: number | null };

export type Decision = {
  /** Novo status, ou null para não alterar o ledger. */
  nextStatus: PaymentStatus | null;
  outcome:
    | "applied_paid"
    | "applied_canceled"
    | "applied_failed"
    | "sent_to_review"
    | "duplicate"
    | "unverified"
    | "not_paid"
    | "ignored";
  reason: string;
};

/**
 * Decide o que fazer com um evento do provedor. O webhook da InfinitePay não é assinado,
 * então nada é marcado como pago sem que o payment_check confirme pagamento e valor.
 * Reaplicar o mesmo evento nunca altera o ledger duas vezes.
 */
export function decidePaymentUpdate(
  payment: LedgerSnapshot,
  event: { type: ProviderEventType; transactionNsu: string | null },
  check: CheckResult | null,
): Decision {
  const noop = (outcome: Decision["outcome"], reason: string): Decision => ({
    nextStatus: null,
    outcome,
    reason,
  });
  const review = (reason: string): Decision =>
    payment.status === "manual_review" || payment.status === "refunded"
      ? noop("ignored", reason)
      : { nextStatus: "manual_review", outcome: "sent_to_review", reason };

  switch (event.type) {
    case "paid": {
      if (payment.status === "paid") {
        return payment.transaction_nsu === event.transactionNsu
          ? noop("duplicate", "Pagamento já registrado para esta transação")
          : noop("ignored", "Pedido já pago por outra transação; conferir manualmente");
      }
      if (!check) return noop("unverified", "Não foi possível validar com a InfinitePay");
      if (!check.paid) return noop("not_paid", "A InfinitePay não confirma este pagamento");
      if (check.amountCents !== payment.amount_cents) {
        return review(
          `Valor confirmado (${String(check.amountCents)}) difere do esperado (${payment.amount_cents})`,
        );
      }
      if (payment.status !== "pending") {
        return review(`Pagamento confirmado para pedido com status ${payment.status}`);
      }
      return { nextStatus: "paid", outcome: "applied_paid", reason: "Pagamento validado" };
    }
    case "canceled":
    case "failed": {
      if (payment.status === "pending") {
        if (check?.paid) return review("Evento de cancelamento/falha, mas a InfinitePay indica pago");
        return event.type === "canceled"
          ? { nextStatus: "canceled", outcome: "applied_canceled", reason: "Cobrança cancelada" }
          : { nextStatus: "failed", outcome: "applied_failed", reason: "Pagamento falhou" };
      }
      if (payment.status === "paid") return review("Cancelamento/falha informado para pedido pago");
      return noop("ignored", "Sem alteração necessária");
    }
    case "refunded": {
      if (payment.status === "paid") return review("Estorno informado pela InfinitePay; confirmar manualmente");
      return noop("ignored", "Estorno informado para pedido que não está pago");
    }
    default:
      return noop("ignored", "Tipo de evento desconhecido");
  }
}
