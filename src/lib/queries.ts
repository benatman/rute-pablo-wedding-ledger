import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

import type {
  AuditEntry,
  Gift,
  GiftCategory,
  GuestWithInvitation,
  Invitation,
  Payment,
  PaymentEvent,
} from "./domain";

// Todas as leituras passam pelo cliente do navegador com a sessão do admin:
// as regras de acesso do banco decidem o que cada conta pode ver.

export const guestsQuery = queryOptions({
  queryKey: ["guests"],
  queryFn: async (): Promise<GuestWithInvitation[]> => {
    const { data, error } = await supabase
      .from("guests")
      .select("*, invitation:invitations!inner(*)")
      .order("position");
    if (error) throw error;
    return [...(data as GuestWithInvitation[])].sort(
      (a, b) => a.invitation.number - b.invitation.number || a.position - b.position,
    );
  },
});

export const invitationsQuery = queryOptions({
  queryKey: ["invitations"],
  queryFn: async (): Promise<Invitation[]> => {
    const { data, error } = await supabase.from("invitations").select("*").order("number");
    if (error) throw error;
    return data;
  },
});

export const giftCategoriesQuery = queryOptions({
  queryKey: ["gift_categories"],
  queryFn: async (): Promise<GiftCategory[]> => {
    const { data, error } = await supabase
      .from("gift_categories")
      .select("*")
      .order("position")
      .order("name");
    if (error) throw error;
    return data;
  },
});

export const giftsQuery = queryOptions({
  queryKey: ["gifts"],
  queryFn: async (): Promise<Gift[]> => {
    const { data, error } = await supabase
      .from("gifts")
      .select("*")
      .eq("is_available", true)
      .order("name");
    if (error) throw error;
    return data;
  },
});

export const paymentsQuery = queryOptions({
  queryKey: ["payments"],
  queryFn: async (): Promise<Payment[]> => {
    const all: Payment[] = [];
    const page = 1000;
    for (let from = 0; ; from += page) {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("is_test", false)
        .order("created_at", { ascending: false })
        .range(from, from + page - 1);
      if (error) throw error;
      all.push(...data);
      if (data.length < page) break;
    }
    return all;
  },
});

export const paymentEventsQuery = queryOptions({
  queryKey: ["payment_events"],
  queryFn: async (): Promise<PaymentEvent[]> => {
    const { data, error } = await supabase
      .from("payment_events")
      .select("*")
      .order("received_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data;
  },
});

export type DashboardStats = {
  invitations_total: number;
  guests_total: number;
  confirmed: number;
  pending: number;
  declined: number;
  gifts_total: number;
  gifts_paid: number;
  payments_paid: number;
  received_cents: number;
  manual_review_count: number;
  manual_review_cents: number;
  pending_count: number;
  pending_cents: number;
  canceled_count: number;
  canceled_cents: number;
  refunded_count: number;
  refunded_cents: number;
};

export const dashboardStatsQuery = queryOptions({
  queryKey: ["dashboard_stats"],
  queryFn: async (): Promise<DashboardStats> => {
    const { data, error } = await supabase.rpc("get_dashboard_stats");
    if (error) throw error;
    return data as unknown as DashboardStats;
  },
});

export const auditQuery = queryOptions({
  queryKey: ["audit_log"],
  queryFn: async (): Promise<AuditEntry[]> => {
    const { data, error } = await supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return data;
  },
});

export function recordAuditQuery(table: string, recordId: string) {
  return queryOptions({
    queryKey: ["audit_log", table, recordId],
    queryFn: async (): Promise<AuditEntry[]> => {
      const { data, error } = await supabase
        .from("audit_log")
        .select("*")
        .eq("table_name", table)
        .eq("record_id", recordId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data;
    },
  });
}

export type AdminAccount = { user_id: string; display_name: string | null; email: string };

/** Admins conhecidos (convites já usados), para mostrar quem fez cada alteração. */
export const adminAccountsQuery = queryOptions({
  queryKey: ["admin_accounts"],
  queryFn: async (): Promise<AdminAccount[]> => {
    const { data, error } = await supabase
      .from("admin_invitations")
      .select("email, display_name, used_by")
      .not("used_by", "is", null);
    if (error) throw error;
    return data.flatMap((r) =>
      r.used_by ? [{ user_id: r.used_by, display_name: r.display_name, email: r.email }] : [],
    );
  },
});

export function isAdminQuery(userId: string) {
  return queryOptions({
    queryKey: ["is_admin", userId],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });
}
