import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { GuestImportDialog } from "@/components/panel/guest-import-dialog";

import {
  ErrorBlock,
  EmptyState,
  Field,
  LoadingBlock,
  NativeSelect,
  PageHeader,
  RsvpBadge,
} from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  RSVP_LABELS,
  RSVP_STATUSES,
  countRsvp,
  guestCategory,
  guestTable,
  type GuestWithInvitation,
  type Invitation,
  type RsvpStatus,
} from "@/lib/domain";
import {
  downloadCsv,
  emptyToNull,
  formatDateTime,
  fromLocalInput,
  toCsv,
  toLocalInput,
} from "@/lib/format";
import { guestsQuery } from "@/lib/queries";

type Search = { q?: string; status?: RsvpStatus; grupo?: string; mesa?: string; categoria?: string };

export const Route = createFileRoute("/_authenticated/convidados")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const text = (key: string) => {
      const v = s[key];
      return typeof v === "string" && v !== "" ? v : undefined;
    };
    const status = text("status");
    const q = text("q");
    const grupo = text("grupo");
    const mesa = text("mesa");
    const categoria = text("categoria");
    return {
      ...(q ? { q } : {}),
      ...(status && (RSVP_STATUSES as readonly string[]).includes(status)
        ? { status: status as RsvpStatus }
        : {}),
      ...(grupo ? { grupo } : {}),
      ...(mesa ? { mesa } : {}),
      ...(categoria ? { categoria } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Convidados e RSVP — Painel dos Noivos" }] }),
  component: GuestsPage,
});

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function GuestsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const guests = useQuery(guestsQuery);
  const [selected, setSelected] = useState<{ invitationId: string; guestId: string | null } | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const setFilter = (key: keyof Search, value: string) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const next: Search = { ...prev };
        delete next[key];
        return value ? { ...next, [key]: value } : next;
      },
      replace: true,
    });

  const all = useMemo(() => guests.data ?? [], [guests.data]);
  const options = useMemo(() => {
    const groups = new Map<string, string>();
    const tables = new Set<string>();
    const categories = new Set<string>();
    for (const g of all) {
      groups.set(g.invitation_id, `${g.invitation.number}. ${g.invitation.group_name}`);
      const t = guestTable(g);
      if (t) tables.add(t);
      const c = guestCategory(g);
      if (c) categories.add(c);
    }
    const sort = (a: string, b: string) => a.localeCompare(b, "pt-BR", { numeric: true });
    return {
      groups: [...groups.entries()],
      tables: [...tables].sort(sort),
      categories: [...categories].sort(sort),
    };
  }, [all]);

  const filtered = useMemo(() => {
    const q = search.q ? normalize(search.q) : "";
    return all.filter((g) => {
      if (search.status && g.rsvp_status !== search.status) return false;
      if (search.grupo && g.invitation_id !== search.grupo) return false;
      if (search.mesa && guestTable(g) !== search.mesa) return false;
      if (search.categoria && guestCategory(g) !== search.categoria) return false;
      if (q && !normalize(g.full_name).includes(q) && !normalize(g.invitation.group_name).includes(q)) {
        return false;
      }
      return true;
    });
  }, [all, search]);

  const counts = countRsvp(filtered);
  const hasFilters = Object.keys(search).length > 0;

  const exportCsv = () => {
    const csv = toCsv(
      ["Convite", "Grupo", "Nome", "Categoria", "Mesa", "Status", "Telefone", "Respondido em", "Respondido por", "Observações"],
      filtered.map((g) => [
        g.invitation.number,
        g.invitation.group_name,
        g.full_name,
        guestCategory(g),
        guestTable(g),
        RSVP_LABELS[g.rsvp_status],
        g.rsvp_phone,
        g.rsvp_at ? formatDateTime(g.rsvp_at) : "",
        g.rsvp_responded_by,
        g.rsvp_notes,
      ]),
    );
    downloadCsv("convidados-rsvp.csv", csv);
  };

  return (
    <>
      <PageHeader
        eyebrow="Convidados"
        title="Convidados e RSVP"
        description="Uma linha por pessoa. O grupo e a mesa aparecem em todas as linhas para diferenciar homônimos de famílias diferentes."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setAddOpen(true)}>Adicionar convidado</Button>
            <GuestImportDialog />
            <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
              Exportar CSV
            </Button>
          </div>
        }
      />

      {guests.isPending ? (
        <LoadingBlock />
      ) : guests.isError ? (
        <ErrorBlock error={guests.error} />
      ) : all.length === 0 ? (
        <EmptyState title="Lista de convidados ainda não importada">
          Aguardando o PDF oficial. A importação só é aceita com exatamente {EXPECTED_GUESTS} pessoas
          em {EXPECTED_INVITATIONS} convites, todos como pendentes.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Buscar por nome ou grupo" htmlFor="f-q">
              <Input
                id="f-q"
                type="search"
                placeholder="Ex.: Maria, Família Silva"
                value={search.q ?? ""}
                onChange={(e) => setFilter("q", e.target.value)}
              />
            </Field>
            <Field label="Status" htmlFor="f-status">
              <NativeSelect id="f-status" value={search.status ?? ""} onChange={(e) => setFilter("status", e.target.value)}>
                <option value="">Todos</option>
                {RSVP_STATUSES.map((s) => (
                  <option key={s} value={s}>{RSVP_LABELS[s]}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Grupo" htmlFor="f-grupo">
              <NativeSelect id="f-grupo" value={search.grupo ?? ""} onChange={(e) => setFilter("grupo", e.target.value)}>
                <option value="">Todos</option>
                {options.groups.map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Mesa" htmlFor="f-mesa">
              <NativeSelect id="f-mesa" value={search.mesa ?? ""} onChange={(e) => setFilter("mesa", e.target.value)}>
                <option value="">Todas</option>
                {options.tables.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Categoria" htmlFor="f-categoria">
              <NativeSelect id="f-categoria" value={search.categoria ?? ""} onChange={(e) => setFilter("categoria", e.target.value)}>
                <option value="">Todas</option>
                {options.categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              {counts.total} {counts.total === 1 ? "pessoa" : "pessoas"} · {counts.confirmed} confirmados ·{" "}
              {counts.pending} pendentes · {counts.declined} recusas
            </p>
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
                Limpar filtros
              </Button>
            ) : null}
          </div>

          <div className="rounded-md border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Grupo (convite)</TableHead>
                  <TableHead>Mesa</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Respondido em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      Nenhuma pessoa encontrada com estes filtros.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell>
                        <button
                          type="button"
                          className="text-left font-medium text-foreground underline-offset-4 hover:underline"
                          onClick={() => setSelected({ invitationId: g.invitation_id, guestId: g.id })}
                        >
                          {g.full_name}
                        </button>
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          className="text-left text-primary underline-offset-4 hover:underline"
                          onClick={() => setSelected({ invitationId: g.invitation_id, guestId: null })}
                        >
                          {g.invitation.number}. {g.invitation.group_name}
                        </button>
                      </TableCell>
                      <TableCell>{guestTable(g) ?? "—"}</TableCell>
                      <TableCell>{guestCategory(g) ?? "—"}</TableCell>
                      <TableCell><RsvpBadge status={g.rsvp_status} /></TableCell>
                      <TableCell>{g.rsvp_phone ?? "—"}</TableCell>
                      <TableCell>{formatDateTime(g.rsvp_at)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <GuestAddForm guests={all} onDone={() => setAddOpen(false)} />
        </SheetContent>
      </Sheet>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {selected ? (
            <InvitationDetail
              members={all.filter((g) => g.invitation_id === selected.invitationId)}
              guestId={selected.guestId}
              onSelectGuest={(guestId) => setSelected({ invitationId: selected.invitationId, guestId })}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}


function GuestAddForm({ guests, onDone }: { guests: GuestWithInvitation[]; onDone: () => void }) {
  const invalidate = useInvalidateGuests();
  const [fullName, setFullName] = useState("");
  const [invitationId, setInvitationId] = useState("");
  const [createGroup, setCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [table, setTable] = useState("");
  const [category, setCategory] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const invitations = [...new Map(guests.map((g) => [g.invitation_id, g.invitation])).values()]
    .sort((a,b) => a.number-b.number);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = fullName.trim();
    if (!name) { toast.error("Informe o nome completo."); return; }
    if (!createGroup && !invitationId) { toast.error("Selecione um grupo ou crie um novo."); return; }
    if (createGroup && !groupName.trim()) { toast.error("Informe o nome do novo grupo."); return; }
    setBusy(true);
    try {
      let targetId = invitationId;
      if (createGroup) {
        const { data: current, error: readError } = await supabase.from("invitations").select("number").order("number", { ascending: false }).limit(1).maybeSingle();
        if (readError) throw readError;
        const { data: created, error } = await supabase.from("invitations").insert({
          number: (current?.number ?? 0) + 1,
          group_name: groupName.trim(),
          table_label: emptyToNull(table),
          category: emptyToNull(category),
        }).select("id").single();
        if (error) throw error;
        targetId = created.id;
      }
      const { data: existing, error: positionError } = await supabase.from("guests").select("position").eq("invitation_id", targetId).order("position", { ascending: false }).limit(1).maybeSingle();
      if (positionError) throw positionError;
      const { error } = await supabase.from("guests").insert({
        invitation_id: targetId,
        full_name: name,
        position: (existing?.position ?? 0) + 1,
        table_label: createGroup ? null : emptyToNull(table),
        category: createGroup ? null : emptyToNull(category),
        rsvp_phone: emptyToNull(phone),
        rsvp_status: "pending",
      });
      if (error) throw error;
      await invalidate();
      toast.success("Convidado adicionado como pendente.");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível adicionar o convidado.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="grid gap-4 px-4 pb-8">
    <SheetHeader className="px-0"><SheetTitle className="font-serif text-3xl">Adicionar convidado</SheetTitle><SheetDescription>Inclua uma pessoa em um grupo existente ou crie um novo convite. O RSVP começa como pendente.</SheetDescription></SheetHeader>
    <Field label="Nome completo" htmlFor="new-guest-name"><Input id="new-guest-name" value={fullName} maxLength={200} onChange={e=>setFullName(e.target.value)} required /></Field>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={createGroup} onChange={e=>setCreateGroup(e.target.checked)} /> Criar um novo grupo / convite</label>
    {createGroup ? <Field label="Nome do grupo" htmlFor="new-group-name"><Input id="new-group-name" value={groupName} maxLength={200} onChange={e=>setGroupName(e.target.value)} required /></Field> : <Field label="Grupo existente" htmlFor="new-guest-group"><NativeSelect id="new-guest-group" value={invitationId} onChange={e=>setInvitationId(e.target.value)}><option value="">Selecione um grupo</option>{invitations.map(i=><option key={i.id} value={i.id}>{i.number}. {i.group_name}</option>)}</NativeSelect></Field>}
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Mesa" htmlFor="new-guest-table"><Input id="new-guest-table" value={table} maxLength={60} onChange={e=>setTable(e.target.value)} /></Field><Field label="Setor / categoria" htmlFor="new-guest-category"><Input id="new-guest-category" value={category} maxLength={80} onChange={e=>setCategory(e.target.value)} /></Field></div>
    <Field label="Telefone para contato" htmlFor="new-guest-phone" hint="Opcional. Inclua DDD; este número ficará associado ao convidado."><Input id="new-guest-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" value={phone} maxLength={40} onChange={e=>setPhone(e.target.value)} /></Field>
    <Button type="submit" disabled={busy}>{busy ? "Adicionando…" : "Adicionar convidado"}</Button>
  </form>;
}

function useInvalidateGuests() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["guests"] }),
      queryClient.invalidateQueries({ queryKey: ["invitations"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
      queryClient.invalidateQueries({ queryKey: ["audit_log"] }),
    ]);
}

function InvitationDetail({
  members,
  guestId,
  onSelectGuest,
}: {
  members: GuestWithInvitation[];
  guestId: string | null;
  onSelectGuest: (id: string | null) => void;
}) {
  const first = members[0];
  if (!first) return null;
  const invitation = first.invitation;
  const guest = members.find((m) => m.id === guestId) ?? null;
  const counts = countRsvp(members);

  return (
    <div className="grid gap-6 px-4 pb-8">
      <SheetHeader className="px-0">
        <SheetTitle className="font-serif text-3xl font-medium">
          Convite {invitation.number} · {invitation.group_name}
        </SheetTitle>
        <SheetDescription>
          {counts.total} {counts.total === 1 ? "pessoa" : "pessoas"} · {counts.confirmed} confirmados ·{" "}
          {counts.pending} pendentes · {counts.declined} recusas
        </SheetDescription>
      </SheetHeader>

      <section aria-labelledby="members-heading">
        <h3 id="members-heading" className="mb-2 text-xl">Pessoas do convite</h3>
        <ul className="divide-y divide-border rounded-md border border-border">
          {members.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                aria-pressed={m.id === guestId}
                onClick={() => onSelectGuest(m.id === guestId ? null : m.id)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-accent aria-pressed:bg-accent"
              >
                <span className="min-w-0 truncate font-medium">{m.full_name}</span>
                <RsvpBadge status={m.rsvp_status} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {guest ? (
        <GuestForm key={`${guest.id}:${guest.updated_at}`} guest={guest} />
      ) : (
        <InvitationForm key={`${invitation.id}:${invitation.updated_at}`} invitation={invitation} />
      )}
    </div>
  );
}

function GuestForm({ guest }: { guest: GuestWithInvitation }) {
  const invalidate = useInvalidateGuests();
  const [form, setForm] = useState({
    full_name: guest.full_name,
    category: guest.category ?? "",
    table_label: guest.table_label ?? "",
    rsvp_status: guest.rsvp_status,
    rsvp_phone: guest.rsvp_phone ?? "",
    rsvp_at: toLocalInput(guest.rsvp_at),
    rsvp_responded_by: guest.rsvp_responded_by ?? "",
    rsvp_notes: guest.rsvp_notes ?? "",
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const name = form.full_name.trim();
      if (!name) throw new Error("O nome não pode ficar em branco.");
      const { error } = await supabase
        .from("guests")
        .update({
          full_name: name,
          category: emptyToNull(form.category),
          table_label: emptyToNull(form.table_label),
          rsvp_status: form.rsvp_status,
          rsvp_phone: emptyToNull(form.rsvp_phone),
          rsvp_at: fromLocalInput(form.rsvp_at),
          rsvp_responded_by: emptyToNull(form.rsvp_responded_by),
          rsvp_notes: emptyToNull(form.rsvp_notes),
        })
        .eq("id", guest.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Alteração salva e registrada na auditoria.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível salvar."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-md border border-border bg-card p-4">
      <h3 className="text-xl">Editar pessoa</h3>
      <Field label="Nome" htmlFor="g-name">
        <Input id="g-name" value={form.full_name} maxLength={200} onChange={(e) => set("full_name", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mesa" htmlFor="g-table" hint={guest.table_label ? undefined : `Do convite: ${guest.invitation.table_label ?? "sem mesa"}`}>
          <Input id="g-table" value={form.table_label} maxLength={60} onChange={(e) => set("table_label", e.target.value)} />
        </Field>
        <Field label="Categoria" htmlFor="g-category" hint={guest.category ? undefined : `Do convite: ${guest.invitation.category ?? "sem categoria"}`}>
          <Input id="g-category" value={form.category} maxLength={80} onChange={(e) => set("category", e.target.value)} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status do RSVP" htmlFor="g-status">
          <NativeSelect id="g-status" value={form.rsvp_status} onChange={(e) => set("rsvp_status", e.target.value as RsvpStatus)}>
            {RSVP_STATUSES.map((s) => (
              <option key={s} value={s}>{RSVP_LABELS[s]}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Data e hora da resposta" htmlFor="g-at" hint="Em branco: preenchida ao sair de pendente.">
          <Input id="g-at" type="datetime-local" value={form.rsvp_at} onChange={(e) => set("rsvp_at", e.target.value)} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefone" htmlFor="g-phone">
          <Input id="g-phone" type="tel" value={form.rsvp_phone} maxLength={40} onChange={(e) => set("rsvp_phone", e.target.value)} />
        </Field>
        <Field label="Respondido por" htmlFor="g-by">
          <Input id="g-by" value={form.rsvp_responded_by} maxLength={160} onChange={(e) => set("rsvp_responded_by", e.target.value)} />
        </Field>
      </div>
      <Field label="Observações" htmlFor="g-notes">
        <Textarea id="g-notes" rows={3} value={form.rsvp_notes} maxLength={2000} onChange={(e) => set("rsvp_notes", e.target.value)} />
      </Field>
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? "Salvando…" : "Salvar pessoa"}
      </Button>
    </form>
  );
}

function InvitationForm({ invitation }: { invitation: Invitation }) {
  const invalidate = useInvalidateGuests();
  const [form, setForm] = useState({
    group_name: invitation.group_name,
    table_label: invitation.table_label ?? "",
    category: invitation.category ?? "",
    notes: invitation.notes ?? "",
  });
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const name = form.group_name.trim();
      if (!name) throw new Error("O nome do grupo não pode ficar em branco.");
      const { error } = await supabase
        .from("invitations")
        .update({
          group_name: name,
          table_label: emptyToNull(form.table_label),
          category: emptyToNull(form.category),
          notes: emptyToNull(form.notes),
        })
        .eq("id", invitation.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Convite atualizado e registrado na auditoria.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível salvar."),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid gap-4 rounded-md border border-border bg-card p-4"
    >
      <div>
        <h3 className="text-xl">Editar convite</h3>
        <p className="text-xs text-muted-foreground">Selecione uma pessoa acima para editar o RSVP dela.</p>
      </div>
      <Field label="Nome do grupo" htmlFor="i-group">
        <Input id="i-group" value={form.group_name} maxLength={200} onChange={(e) => set("group_name", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mesa do convite" htmlFor="i-table">
          <Input id="i-table" value={form.table_label} maxLength={60} onChange={(e) => set("table_label", e.target.value)} />
        </Field>
        <Field label="Categoria do convite" htmlFor="i-category">
          <Input id="i-category" value={form.category} maxLength={80} onChange={(e) => set("category", e.target.value)} />
        </Field>
      </div>
      <Field label="Observações do convite" htmlFor="i-notes">
        <Textarea id="i-notes" rows={3} value={form.notes} maxLength={2000} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? "Salvando…" : "Salvar convite"}
      </Button>
    </form>
  );
}
