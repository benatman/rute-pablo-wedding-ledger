import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { EXPECTED_GUESTS, EXPECTED_INVITATIONS, validateGuestImport, type ImportInvitation } from "@/lib/guest-import";

type Props = { onImported?: () => void };
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error("O CSV contém aspas não fechadas.");
  return rows;
}

function readCsv(text: string): ImportInvitation[] {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("O CSV precisa ter cabeçalho e linhas de convidados.");
  const headerRow = rows[0];
  if (!headerRow) throw new Error("Cabeçalho CSV não encontrado.");
  const headers = headerRow.map(normalize);
  const idx = (name: string) => headers.indexOf(normalize(name));
  const groupIdx = idx("grupo"), nameIdx = idx("nome"), tableIdx = idx("mesa"), categoryIdx = idx("categoria"), numberIdx = idx("convite");
  if ([groupIdx, nameIdx, numberIdx].some((i) => i < 0)) {
    throw new Error("Cabeçalhos obrigatórios: convite, grupo, nome. Também pode incluir mesa e categoria.");
  }
  const invitations = new Map<number, ImportInvitation>();
  for (const [line, values] of rows.slice(1).entries()) {
    const number = Number(values[numberIdx]);
    const group = values[groupIdx] ?? "";
    const name = values[nameIdx] ?? "";
    if (!Number.isInteger(number) || number < 1 || !group || !name) {
      throw new Error(`Linha ${line + 2}: informe convite, grupo e nome corretamente.`);
    }
    let invitation = invitations.get(number);
    if (!invitation) {
      invitation = { number, group_name: group, table_label: tableIdx >= 0 ? values[tableIdx] || null : null, members: [] };
      invitations.set(number, invitation);
    } else if (invitation.group_name !== group || invitation.table_label !== (tableIdx >= 0 ? values[tableIdx] || null : null)) {
      throw new Error(`O convite ${number} tem dados de grupo ou mesa inconsistentes entre as linhas.`);
    }
    invitation.members.push({ full_name: name, category: categoryIdx >= 0 ? values[categoryIdx] || null : null, table_label: null });
  }
  return [...invitations.values()].sort((a, b) => a.number - b.number);
}

export function GuestImportDialog({ onImported }: Props) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<ImportInvitation[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const validation = useMemo(() => data ? validateGuestImport(data, { invitations: data.length, guests: data.reduce((sum, invitation) => sum + invitation.members.length, 0) }) : null, [data]);

  async function selectFile(file?: File) {
    setData(null); setError(""); setFileName("");
    if (!file) return;
    try {
      const parsed = readCsv(await file.text());
      setData(parsed); setFileName(file.name);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível ler o CSV."); }
  }

  async function importList() {
    if (!data || !validation?.ok) return;
    setBusy(true);
    try {
      const { data: currentInvitations, error: invReadError } = await supabase.from("invitations").select("*").order("number");
      if (invReadError) throw invReadError;
      const invitationByNumber = new Map((currentInvitations ?? []).map((i) => [i.number, i]));
      for (const item of data) {
        const current = invitationByNumber.get(item.number);
        if (current) {
          const { error } = await supabase.from("invitations").update({
            group_name: item.group_name, table_label: item.table_label ?? null,
          }).eq("id", current.id);
          if (error) throw error;
        } else {
          const { data: inserted, error } = await supabase.from("invitations").insert({
            number: item.number, group_name: item.group_name, table_label: item.table_label ?? null,
          }).select("*").single();
          if (error) throw error;
          invitationByNumber.set(item.number, inserted);
        }
      }

      for (const item of data) {
        const invitation = invitationByNumber.get(item.number);
        if (!invitation) throw new Error(`Não foi possível localizar o convite ${item.number} após a gravação.`);
        const { data: currentGuests, error: guestReadError } = await supabase.from("guests").select("*").eq("invitation_id", invitation.id);
        if (guestReadError) throw guestReadError;
        const existingByName = new Map((currentGuests ?? []).map((g) => [normalize(g.full_name), g]));
        let nextPosition = Math.max(0, ...(currentGuests ?? []).map((g) => g.position)) + 1;
        const toInsert = [];
        for (const member of item.members) {
          const existing = existingByName.get(normalize(member.full_name));
          if (existing) {
            const { error } = await supabase.from("guests").update({
              full_name: member.full_name, category: member.category ?? null,
            }).eq("id", existing.id);
            if (error) throw error;
          } else {
            toInsert.push({
              invitation_id: invitation.id, position: nextPosition++, full_name: member.full_name,
              category: member.category ?? null, table_label: member.table_label ?? null, rsvp_status: "pending" as const,
            });
          }
        }
        if (toInsert.length) {
          const { error } = await supabase.from("guests").insert(toInsert);
          if (error) throw error;
        }
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["guests"] }),
        queryClient.invalidateQueries({ queryKey: ["invitations"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
        queryClient.invalidateQueries({ queryKey: ["audit_log"] }),
      ]);
      toast.success("Lista importada. Respostas RSVP existentes foram preservadas.");
      setOpen(false); setData(null); setFileName(""); onImported?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao importar. Você pode corrigir o CSV e tentar novamente; os RSVP existentes não são redefinidos.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>Importar lista oficial</Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="guest-import-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div><h2 id="guest-import-title" className="font-serif text-2xl">Importar lista de convidados</h2><p className="mt-1 text-sm text-muted-foreground">Selecione um CSV com os cabeçalhos convite, grupo, nome, mesa e categoria.</p></div>
              <button type="button" aria-label="Fechar" onClick={() => setOpen(false)} className="text-xl text-muted-foreground">×</button>
            </div>
            <div className="mt-5 rounded-md border border-border bg-muted/40 p-4 text-sm">
              <p><strong>Formato:</strong> uma pessoa por linha. Pessoas do mesmo convite devem repetir o mesmo número e grupo.</p>
              <p className="mt-1">A quantidade de convites e pessoas pode variar. Novas pessoas entram como pendentes; RSVP já registrado não é sobrescrito.</p>
              <p className="mt-2"><a className="underline" href="data:text/csv;charset=utf-8,convite%2Cgrupo%2Cnome%2Cmesa%2Ccategoria%0A1%2C%22Exemplo%20de%20grupo%22%2C%22Nome%20do%20convidado%22%2C1%2CAdulto" download="modelo-convidados.csv">Baixar modelo CSV</a></p>
            </div>
            <input ref={input} className="mt-4 block w-full text-sm" type="file" accept=".csv,text/csv" onChange={(e) => void selectFile(e.target.files?.[0])} />
            {fileName && <p className="mt-2 text-xs text-muted-foreground">Arquivo: {fileName}</p>}
            {error && <p role="alert" className="mt-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            {validation && (
              <div className="mt-4 rounded-md border border-border p-4">
                <p className="font-medium">Prévia da validação</p>
                <p className="mt-1 text-sm">{validation.invitations} convites · {validation.guests} pessoas</p>
                <p className="mt-1 text-sm">{validation.ok ? "Contagem validada. Novos RSVP serão pendentes." : "A lista ainda não está pronta para importação."}</p>
                {validation.errors.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-destructive">{validation.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
                {validation.ok && <div className="mt-3 max-h-48 overflow-y-auto text-xs text-muted-foreground">{data?.map((inv) => <p key={inv.number}>Convite {inv.number}: {inv.group_name} — {inv.members.length} pessoa(s)</p>)}</div>}
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancelar</Button>
              <Button onClick={() => void importList()} disabled={busy || !validation?.ok}>{busy ? "Importando…" : "Validar e importar"}</Button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
