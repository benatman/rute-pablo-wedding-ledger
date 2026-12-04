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
  members: ImportMember[];
};

export type ImportValidation = {
  ok: boolean;
  invitations: number;
  guests: number;
  errors: string[];
};

/**
 * Confere a lista extraída do PDF antes de gravar no banco: 49 convites, 134 pessoas,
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
      const key = name.toLocaleLowerCase("pt-BR");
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
