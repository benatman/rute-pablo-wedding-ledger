import { supabase } from "@/integrations/supabase/client";

import {
  buildGuestInserts,
  planChangeCount,
  planGuestImport,
  planSignature,
  validateGuestImport,
  type ImportInvitation,
  type ImportPlan,
} from "./guest-import";

/**
 * Grava a importação aprovada. Relê o painel, refaz o plano e só continua se ele for idêntico
 * à prévia aprovada. Só insere convites e pessoas novas e preenche categoria/mesa vazias:
 * nenhum comando daqui toca em RSVP nem apaga registros. Pode ser repetida sem duplicar.
 */
export async function applyGuestImport(
  data: readonly ImportInvitation[],
  approvedSignature: string,
): Promise<ImportPlan> {
  const validation = validateGuestImport(data);
  if (!validation.ok) throw new Error(`Lista inválida: ${validation.errors.join("; ")}`);

  const [invitations, guests] = await Promise.all([
    supabase.from("invitations").select("id, number, group_name, category, table_label"),
    supabase.from("guests").select("id, invitation_id, position, full_name, category, table_label"),
  ]);
  if (invitations.error) throw invitations.error;
  if (guests.error) throw guests.error;

  const plan = planGuestImport(data, invitations.data, guests.data);
  if (planSignature(plan) !== approvedSignature) {
    throw new Error(
      "A lista do painel mudou desde a prévia. Confira a nova prévia e confirme de novo.",
    );
  }
  if (planChangeCount(plan) === 0) return plan;

  const ids = new Map<number, string>();
  if (plan.newInvitations.length > 0) {
    const { data: created, error } = await supabase
      .from("invitations")
      .insert(plan.newInvitations.map(({ guests: _guests, ...inv }) => inv))
      .select("id, number");
    if (error) throw error;
    for (const row of created) ids.set(row.number, row.id);
  }

  const rows = buildGuestInserts(plan, ids);
  if (rows.length > 0) {
    const { error } = await supabase.from("guests").insert(rows);
    if (error) throw error;
  }

  for (const f of plan.metadataFills) {
    // O filtro "is null" garante que um valor preenchido nesse meio-tempo não seja sobrescrito.
    const query =
      f.field === "category"
        ? supabase.from(f.table).update({ category: f.value }).eq("id", f.id).is("category", null)
        : supabase
            .from(f.table)
            .update({ table_label: f.value })
            .eq("id", f.id)
            .is("table_label", null);
    const { error } = await query;
    if (error) throw error;
  }
  return plan;
}
