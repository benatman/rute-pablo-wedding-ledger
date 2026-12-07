/** Totais da lista oficial de convidados. A importação é recusada se não baterem. */
export const EXPECTED_GUESTS = 134;
export const EXPECTED_INVITATIONS = 49;

export type ImportMember = {
  full_name: string;
  category?: string | null;
  table_label?: string | null;
};
export type ImportInvitation = {
  number: number;
  group_name: string;
  category?: string | null;
  table_label?: string | null;
  members: readonly ImportMember[];
};

export type ImportValidation = {
  ok: boolean;
  invitations: number;
  guests: number;
  errors: string[];
};

/**
 * Chave de comparação de nomes: ignora maiúsculas, acentos e espaços repetidos.
 * "José  Ailton" e "JOSE AILTON" são a mesma pessoa dentro de um convite.
 */
export function nameKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

const clean = (v: string | null | undefined): string | null => {
  const t = v?.trim() ?? "";
  return t === "" ? null : t;
};

/**
 * Confere a lista oficial antes de gravar no banco: 49 convites, 134 pessoas,
 * nenhum convite vazio, nenhum nome em branco e nenhuma pessoa repetida dentro do mesmo convite.
 * Homônimos em convites diferentes são permitidos.
 */
export function validateGuestImport(
  data: readonly ImportInvitation[],
  expected: { invitations: number; guests: number } = {
    invitations: EXPECTED_INVITATIONS,
    guests: EXPECTED_GUESTS,
  },
): ImportValidation {
  const errors: string[] = [];
  const numbers = new Set<number>();
  let guests = 0;

  for (const inv of data) {
    if (!Number.isInteger(inv.number) || inv.number <= 0) {
      errors.push(`Convite com número inválido: ${String(inv.number)}`);
    } else if (numbers.has(inv.number)) {
      errors.push(`Número de convite repetido: ${inv.number}`);
    }
    numbers.add(inv.number);
    if (inv.group_name.trim() === "") errors.push(`Convite ${inv.number} sem nome de grupo`);
    if (inv.members.length === 0) errors.push(`Convite ${inv.number} sem pessoas`);

    const seen = new Set<string>();
    for (const m of inv.members) {
      const name = m.full_name.trim();
      if (name === "") {
        errors.push(`Convite ${inv.number} tem pessoa sem nome`);
        continue;
      }
      const key = nameKey(name);
      if (seen.has(key)) errors.push(`Convite ${inv.number} repete a pessoa "${name}"`);
      seen.add(key);
      guests += 1;
    }
  }

  if (data.length !== expected.invitations) {
    errors.push(`Esperados ${expected.invitations} convites, encontrados ${data.length}`);
  }
  if (guests !== expected.guests) {
    errors.push(`Esperadas ${expected.guests} pessoas, encontradas ${guests}`);
  }
  return { ok: errors.length === 0, invitations: data.length, guests, errors };
}

export type ImportNotice = {
  kind: "homonym" | "group_label" | "placeholder";
  invitations: number[];
  message: string;
};

const LABEL_STOPWORDS = new Set(["e", "familia", "noivos", "de", "da", "do", "dos", "das"]);
const PLACEHOLDER = /^(espos[ao]|acompanhante|filh[ao]|namorad[ao]|marido|mulher|convidad[ao])\b/;

/**
 * Pontos da lista que merecem conferência humana. Nenhum deles bloqueia a importação:
 * os nomes são gravados exatamente como estão.
 */
export function findImportNotices(data: readonly ImportInvitation[]): ImportNotice[] {
  const notices: ImportNotice[] = [];

  const byName = new Map<string, { name: string; invitations: number[] }>();
  for (const inv of data) {
    for (const m of inv.members) {
      const key = nameKey(m.full_name);
      if (key === "") continue;
      const entry = byName.get(key) ?? { name: m.full_name.trim(), invitations: [] };
      if (!entry.invitations.includes(inv.number)) entry.invitations.push(inv.number);
      byName.set(key, entry);
    }
  }
  for (const { name, invitations } of byName.values()) {
    if (invitations.length > 1) {
      notices.push({
        kind: "homonym",
        invitations,
        message: `"${name}" aparece nos convites ${invitations.join(", ")}. São tratadas como pessoas diferentes.`,
      });
    }
  }

  for (const inv of data) {
    const memberWords = new Set(
      inv.members.flatMap((m) => nameKey(m.full_name).split(/[^a-z0-9]+/)),
    );
    const missing = nameKey(inv.group_name.replace(/\([^)]*\)/g, " "))
      .split(/[^a-z0-9]+/)
      .filter((w) => w !== "" && !LABEL_STOPWORDS.has(w) && !memberWords.has(w));
    if (missing.length > 0) {
      notices.push({
        kind: "group_label",
        invitations: [inv.number],
        message: `Convite ${inv.number} "${inv.group_name}": o nome do grupo cita ${missing
          .map((w) => `"${w.toUpperCase()}"`)
          .join(", ")}, que não aparece igual entre as pessoas (${inv.members
          .map((m) => m.full_name)
          .join(", ")}).`,
      });
    }
    for (const m of inv.members) {
      if (PLACEHOLDER.test(nameKey(m.full_name))) {
        notices.push({
          kind: "placeholder",
          invitations: [inv.number],
          message: `Convite ${inv.number}: "${m.full_name}" parece não ter nome próprio.`,
        });
      }
    }
  }
  return notices;
}

export type ExistingInvitation = {
  id: string;
  number: number;
  group_name: string;
  category: string | null;
  table_label: string | null;
};
export type ExistingGuest = {
  id: string;
  invitation_id: string;
  position: number;
  full_name: string;
  category: string | null;
  table_label: string | null;
};

export type PlannedGuest = {
  full_name: string;
  position: number;
  category: string | null;
  table_label: string | null;
};
export type MetadataFill = {
  table: "guests" | "invitations";
  id: string;
  field: "category" | "table_label";
  value: string;
};
export type PreviewRow = {
  number: number;
  group_name: string;
  isNew: boolean;
  members: { full_name: string; isNew: boolean }[];
};

/**
 * O que uma importação faria. Só existem três tipos de operação: criar convite, criar pessoa
 * (sempre pendente) e preencher categoria/mesa que estejam vazias. Não há operação capaz de
 * alterar ou apagar RSVP, nome ou registro já existente.
 */
export type ImportPlan = {
  newInvitations: {
    number: number;
    group_name: string;
    category: string | null;
    table_label: string | null;
    guests: PlannedGuest[];
  }[];
  newGuests: (PlannedGuest & { invitation_id: string; invitation_number: number })[];
  metadataFills: MetadataFill[];
  /** Pessoas já existentes, reconhecidas por convite + nome, que ficam intocadas. */
  keptGuests: number;
  /** Registros do painel que não estão na lista oficial: são mantidos. */
  extraGuests: { invitation_number: number; full_name: string }[];
  extraInvitations: { number: number; group_name: string }[];
  /** Diferenças encontradas que a importação NÃO resolve sozinha. */
  warnings: string[];
  projected: { invitations: number; guests: number };
  rows: PreviewRow[];
};

/**
 * Compara a lista oficial com o que já está no painel. Convites são reconhecidos pelo número;
 * pessoas, pelo nome dentro do convite (sem diferenciar maiúsculas e acentos). Assim uma
 * reimportação não duplica ninguém, e homônimos em convites diferentes continuam separados.
 */
export function planGuestImport(
  data: readonly ImportInvitation[],
  existingInvitations: readonly ExistingInvitation[],
  existingGuests: readonly ExistingGuest[],
): ImportPlan {
  const plan: ImportPlan = {
    newInvitations: [],
    newGuests: [],
    metadataFills: [],
    keptGuests: 0,
    extraGuests: [],
    extraInvitations: [],
    warnings: [],
    projected: { invitations: existingInvitations.length, guests: existingGuests.length },
    rows: [],
  };

  const invitationByNumber = new Map(existingInvitations.map((i) => [i.number, i]));
  const guestsByInvitation = new Map<string, ExistingGuest[]>();
  for (const g of existingGuests) {
    const list = guestsByInvitation.get(g.invitation_id) ?? [];
    list.push(g);
    guestsByInvitation.set(g.invitation_id, list);
  }

  const fill = (
    table: MetadataFill["table"],
    id: string,
    label: string,
    current: { category: string | null; table_label: string | null },
    incoming: { category?: string | null; table_label?: string | null },
  ) => {
    for (const field of ["category", "table_label"] as const) {
      const value = clean(incoming[field]);
      if (value === null) continue;
      const now = clean(current[field]);
      if (now === null) plan.metadataFills.push({ table, id, field, value });
      else if (now !== value) {
        plan.warnings.push(
          `${label}: ${field === "category" ? "categoria" : "mesa"} no painel é "${now}" e na lista é "${value}". O valor do painel foi mantido.`,
        );
      }
    }
  };

  const listedNumbers = new Set<number>();
  for (const inv of data) {
    listedNumbers.add(inv.number);
    const existing = invitationByNumber.get(inv.number);
    const row: PreviewRow = {
      number: inv.number,
      group_name: inv.group_name.trim(),
      isNew: !existing,
      members: [],
    };
    plan.rows.push(row);

    if (!existing) {
      const guests = inv.members.map((m, index) => ({
        full_name: m.full_name.trim(),
        position: index + 1,
        category: clean(m.category),
        table_label: clean(m.table_label),
      }));
      plan.newInvitations.push({
        number: inv.number,
        group_name: inv.group_name.trim(),
        category: clean(inv.category),
        table_label: clean(inv.table_label),
        guests,
      });
      row.members = guests.map((g) => ({ full_name: g.full_name, isNew: true }));
      plan.projected.invitations += 1;
      plan.projected.guests += guests.length;
      continue;
    }

    if (nameKey(existing.group_name) !== nameKey(inv.group_name)) {
      plan.warnings.push(
        `Convite ${inv.number}: o grupo no painel é "${existing.group_name}" e na lista é "${inv.group_name.trim()}". O nome do painel foi mantido.`,
      );
    }
    fill("invitations", existing.id, `Convite ${inv.number}`, existing, inv);

    const current = guestsByInvitation.get(existing.id) ?? [];
    const available = new Map<string, ExistingGuest[]>();
    for (const g of current) {
      const key = nameKey(g.full_name);
      const list = available.get(key) ?? [];
      list.push(g);
      available.set(key, list);
    }
    for (const [key, list] of available) {
      if (list.length > 1 && key !== "") {
        plan.warnings.push(
          `Convite ${inv.number}: o painel tem ${list.length} registros de "${list[0]?.full_name ?? key}". Confira se há duplicidade.`,
        );
      }
    }
    let nextPosition = current.reduce((max, g) => Math.max(max, g.position), 0) + 1;
    for (const m of inv.members) {
      const name = m.full_name.trim();
      const match = available.get(nameKey(name))?.shift();
      if (match) {
        plan.keptGuests += 1;
        fill("guests", match.id, `Convite ${inv.number}, ${match.full_name}`, match, m);
        row.members.push({ full_name: match.full_name, isNew: false });
      } else {
        plan.newGuests.push({
          invitation_id: existing.id,
          invitation_number: inv.number,
          full_name: name,
          position: nextPosition,
          category: clean(m.category),
          table_label: clean(m.table_label),
        });
        nextPosition += 1;
        plan.projected.guests += 1;
        row.members.push({ full_name: name, isNew: true });
      }
    }
    for (const leftovers of available.values()) {
      for (const g of leftovers) {
        plan.extraGuests.push({ invitation_number: inv.number, full_name: g.full_name });
      }
    }
  }

  for (const inv of existingInvitations) {
    if (listedNumbers.has(inv.number)) continue;
    plan.extraInvitations.push({ number: inv.number, group_name: inv.group_name });
    for (const g of guestsByInvitation.get(inv.id) ?? []) {
      plan.extraGuests.push({ invitation_number: inv.number, full_name: g.full_name });
    }
  }
  return plan;
}

export function planChangeCount(plan: ImportPlan): number {
  return (
    plan.newInvitations.length +
    plan.newInvitations.reduce((n, i) => n + i.guests.length, 0) +
    plan.newGuests.length +
    plan.metadataFills.length
  );
}

/** Identifica a prévia que o administrador aprovou, para recusar a gravação se algo mudou. */
export function planSignature(plan: ImportPlan): string {
  return JSON.stringify([plan.newInvitations, plan.newGuests, plan.metadataFills]);
}

export type GuestInsertRow = PlannedGuest & { invitation_id: string; rsvp_status: "pending" };

/** Linhas de pessoas a criar. Toda pessoa nova entra como pendente, sem dados de RSVP. */
export function buildGuestInserts(
  plan: ImportPlan,
  newInvitationIds: ReadonlyMap<number, string>,
): GuestInsertRow[] {
  const rows: GuestInsertRow[] = [];
  for (const inv of plan.newInvitations) {
    const id = newInvitationIds.get(inv.number);
    if (!id) throw new Error(`Convite ${inv.number} não foi criado; importação interrompida.`);
    for (const g of inv.guests) rows.push({ ...g, invitation_id: id, rsvp_status: "pending" });
  }
  for (const { invitation_number: _n, ...g } of plan.newGuests) {
    rows.push({ ...g, rsvp_status: "pending" });
  }
  return rows;
}
