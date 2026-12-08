import { describe, expect, it } from "vitest";

import {
  buildGuestInserts,
  findImportNotices,
  planChangeCount,
  planGuestImport,
  validateGuestImport,
  type ExistingGuest,
  type ExistingInvitation,
  type ImportInvitation,
} from "@/lib/guest-import";
import { OFFICIAL_GUEST_LIST } from "@/lib/guest-list-official";

/** Simula o painel depois de uma importação completa da lista. */
function imported(data: readonly ImportInvitation[]) {
  const invitations: ExistingInvitation[] = [];
  const guests: ExistingGuest[] = [];
  for (const inv of data) {
    const id = `inv-${inv.number}`;
    invitations.push({
      id,
      number: inv.number,
      group_name: inv.group_name,
      category: null,
      table_label: null,
    });
    inv.members.forEach((m, index) =>
      guests.push({
        id: `${id}-g${index + 1}`,
        invitation_id: id,
        position: index + 1,
        full_name: m.full_name,
        category: null,
        table_label: null,
      }),
    );
  }
  return { invitations, guests };
}

describe("lista oficial de convidados", () => {
  it("tem exatamente 49 convites e 134 pessoas", () => {
    const v = validateGuestImport(OFFICIAL_GUEST_LIST, { invitations: 49, guests: 134 });
    expect(v.errors).toEqual([]);
    expect(v.invitations).toBe(49);
    expect(v.guests).toBe(134);
  });

  it("recusa a lista quando os totais não batem", () => {
    const v = validateGuestImport(OFFICIAL_GUEST_LIST.slice(1), { invitations: 49, guests: 134 });
    expect(v.ok).toBe(false);
    expect(v.errors).toContain("Esperados 49 convites, encontrados 48");
    expect(v.errors).toContain("Esperadas 134 pessoas, encontradas 132");
  });

  it("recusa pessoa repetida no mesmo convite, mesmo com acento ou caixa diferente", () => {
    const v = validateGuestImport(
      [{ number: 1, group_name: "A", members: [{ full_name: "José" }, { full_name: "JOSE" }] }],
      { invitations: 1, guests: 2 },
    );
    expect(v.errors).toContain('Convite 1 repete a pessoa "JOSE"');
  });

  it("aponta homônimos em convites diferentes sem bloquear", () => {
    const stella = findImportNotices(OFFICIAL_GUEST_LIST).find(
      (n) => n.kind === "homonym" && n.message.startsWith('"STELLA"'),
    );
    expect(stella?.invitations).toEqual([2, 37, 38]);
  });

  it("aponta grupo cujo nome não bate com as pessoas e pessoa sem nome próprio", () => {
    const notices = findImportNotices(OFFICIAL_GUEST_LIST);
    expect(notices.some((n) => n.kind === "group_label" && n.invitations[0] === 15)).toBe(true);
    expect(notices.some((n) => n.kind === "placeholder" && n.invitations[0] === 27)).toBe(true);
  });
});

describe("plano de importação", () => {
  it("em painel vazio cria 49 convites e 134 pessoas, todas pendentes", () => {
    const plan = planGuestImport(OFFICIAL_GUEST_LIST, [], []);
    expect(plan.newInvitations).toHaveLength(49);
    expect(plan.projected).toEqual({ invitations: 49, guests: 134 });

    const ids = new Map(plan.newInvitations.map((i) => [i.number, `inv-${i.number}`]));
    const rows = buildGuestInserts(plan, ids);
    expect(rows).toHaveLength(134);
    expect(rows.every((r) => r.rsvp_status === "pending")).toBe(true);
  });

  it("reimportar a mesma lista não cria nem altera nada", () => {
    const { invitations, guests } = imported(OFFICIAL_GUEST_LIST);
    const plan = planGuestImport(OFFICIAL_GUEST_LIST, invitations, guests);
    expect(planChangeCount(plan)).toBe(0);
    expect(plan.keptGuests).toBe(134);
    expect(plan.projected).toEqual({ invitations: 49, guests: 134 });
    expect(plan.warnings).toEqual([]);
  });

  it("reconhece a pessoa existente pelo convite e nome, sem duplicar, e só cria a nova", () => {
    const existing = imported([
      { number: 1, group_name: "FAMÍLIA A", members: [{ full_name: "José Ailton" }] },
      { number: 2, group_name: "FAMÍLIA B", members: [{ full_name: "STELLA" }] },
    ]);
    const plan = planGuestImport(
      [
        {
          number: 1,
          group_name: "FAMÍLIA A",
          members: [{ full_name: "JOSE  AILTON" }, { full_name: "STELLA" }],
        },
        { number: 2, group_name: "FAMÍLIA B", members: [{ full_name: "STELLA" }] },
      ],
      existing.invitations,
      existing.guests,
    );
    expect(plan.keptGuests).toBe(2);
    expect(plan.newInvitations).toEqual([]);
    expect(plan.newGuests).toEqual([
      {
        invitation_id: "inv-1",
        invitation_number: 1,
        full_name: "STELLA",
        position: 2,
        category: null,
        table_label: null,
      },
    ]);
    expect(buildGuestInserts(plan, new Map())[0]?.rsvp_status).toBe("pending");
  });

  it("nenhuma operação do plano carrega campos de RSVP de pessoas existentes", () => {
    const { invitations, guests } = imported(OFFICIAL_GUEST_LIST);
    const withMeta = OFFICIAL_GUEST_LIST.map((inv) => ({
      ...inv,
      members: inv.members.map((m) => ({ ...m, table_label: "Mesa 1" })),
    }));
    const plan = planGuestImport(withMeta, invitations, guests);
    expect(plan.newGuests).toEqual([]);
    expect(plan.metadataFills).toHaveLength(134);
    expect(new Set(plan.metadataFills.map((f) => f.field))).toEqual(new Set(["table_label"]));
  });

  it("não sobrescreve mesa já preenchida nem remove quem está fora da lista", () => {
    const existing = imported([
      { number: 1, group_name: "A", members: [{ full_name: "ANA" }, { full_name: "EXTRA" }] },
    ]);
    const ana = existing.guests[0];
    if (ana) ana.table_label = "Mesa 7";
    const plan = planGuestImport(
      [{ number: 1, group_name: "A", members: [{ full_name: "ANA", table_label: "Mesa 2" }] }],
      existing.invitations,
      existing.guests,
    );
    expect(planChangeCount(plan)).toBe(0);
    expect(plan.warnings).toHaveLength(1);
    expect(plan.extraGuests).toEqual([{ invitation_number: 1, full_name: "EXTRA" }]);
  });
});
