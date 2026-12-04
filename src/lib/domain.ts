import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

export type Invitation = Tables["invitations"]["Row"];
export type Guest = Tables["guests"]["Row"];
export type GuestWithInvitation = Guest & { invitation: Invitation };
export type GiftCategory = Tables["gift_categories"]["Row"];
export type Gift = Tables["gifts"]["Row"];
export type Payment = Tables["payments"]["Row"];
export type PaymentEvent = Tables["payment_events"]["Row"];
export type AuditEntry = Tables["audit_log"]["Row"];

export type RsvpStatus = Enums["rsvp_status"];
export type PaymentStatus = Enums["payment_status"];
export type PaymentMethod = Enums["payment_method"];
export type PaymentOrigin = Enums["payment_origin"];

export const RSVP_STATUSES: readonly RsvpStatus[] = ["pending", "confirmed", "declined"];
export const RSVP_LABELS: Record<RsvpStatus, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  declined: "Recusou",
};

export const PAYMENT_STATUSES: readonly PaymentStatus[] = [
  "pending",
  "paid",
  "refunded",
  "canceled",
  "failed",
  "manual_review",
];
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  refunded: "Estornado",
  canceled: "Cancelado",
  failed: "Falhou",
  manual_review: "Em revisão manual",
};
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  card: "Cartão",
  manual: "Manual",
};
export const PAYMENT_ORIGIN_LABELS: Record<PaymentOrigin, string> = {
  infinitepay_checkout: "InfinitePay (checkout)",
  infinitepay_webhook: "InfinitePay (webhook)",
  pix_static: "PIX estático",
  manual: "Lançamento manual",
  public_site: "Site público",
};

/** Mesa e categoria da pessoa, herdando do convite quando a pessoa não tem valor próprio. */
export function guestTable(g: GuestWithInvitation): string | null {
  return g.table_label ?? g.invitation.table_label;
}
export function guestCategory(g: GuestWithInvitation): string | null {
  return g.category ?? g.invitation.category;
}

export type RsvpCounts = {
  total: number;
  confirmed: number;
  pending: number;
  declined: number;
  /** Fração de 0 a 1 de pessoas que já responderam (confirmaram ou recusaram). */
  responseRate: number;
};

export function countRsvp(guests: readonly { rsvp_status: RsvpStatus }[]): RsvpCounts {
  let confirmed = 0;
  let declined = 0;
  for (const g of guests) {
    if (g.rsvp_status === "confirmed") confirmed += 1;
    else if (g.rsvp_status === "declined") declined += 1;
  }
  const total = guests.length;
  return {
    total,
    confirmed,
    declined,
    pending: total - confirmed - declined,
    responseRate: total === 0 ? 0 : (confirmed + declined) / total,
  };
}

/** Mesmas transições que o banco aceita (trigger payments_guard). */
const TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  pending: ["paid", "canceled", "failed", "manual_review"],
  manual_review: ["paid", "canceled", "failed"],
  paid: ["refunded", "manual_review"],
  canceled: ["manual_review"],
  failed: ["manual_review"],
  refunded: [],
};
export function allowedPaymentTransitions(status: PaymentStatus): readonly PaymentStatus[] {
  return TRANSITIONS[status];
}
export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export type FinancialSummary = {
  receivedCents: number;
  paidCount: number;
  reviewCents: number;
  reviewCount: number;
  pendingCents: number;
  pendingCount: number;
  canceledCents: number;
  canceledCount: number;
  refundedCents: number;
  refundedCount: number;
};

type PaymentAmounts = Pick<Payment, "status" | "amount_cents" | "paid_amount_cents">;

/** Só pagamentos com status "paid" contam como receita. */
export function summarizePayments(payments: readonly PaymentAmounts[]): FinancialSummary {
  const s: FinancialSummary = {
    receivedCents: 0,
    paidCount: 0,
    reviewCents: 0,
    reviewCount: 0,
    pendingCents: 0,
    pendingCount: 0,
    canceledCents: 0,
    canceledCount: 0,
    refundedCents: 0,
    refundedCount: 0,
  };
  for (const p of payments) {
    const settled = p.paid_amount_cents ?? p.amount_cents;
    switch (p.status) {
      case "paid":
        s.receivedCents += settled;
        s.paidCount += 1;
        break;
      case "manual_review":
        s.reviewCents += p.amount_cents;
        s.reviewCount += 1;
        break;
      case "pending":
        s.pendingCents += p.amount_cents;
        s.pendingCount += 1;
        break;
      case "canceled":
      case "failed":
        s.canceledCents += p.amount_cents;
        s.canceledCount += 1;
        break;
      case "refunded":
        s.refundedCents += settled;
        s.refundedCount += 1;
        break;
    }
  }
  return s;
}
