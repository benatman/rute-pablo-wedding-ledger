import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Users, Plus, Pencil, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, LoadingBlock, ErrorBlock, StatCard } from "@/components/panel/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { guestsQuery } from "@/lib/queries";
import { guestTable, guestCategory } from "@/lib/domain";

export const Route = createFileRoute("/_authenticated/mesas-setores")({ component: SeatingPage });

function SeatingPage() {
  const queryClient = useQueryClient();
  const q = useQuery(guestsQuery);
  const guests = q.data ?? [];
  const [newTable, setNewTable] = useState("");
  const [renameFrom, setRenameFrom] = useState<string | null>(null);
  const [renameTo, setRenameTo] = useState("");
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const tables = useMemo(() => {
    const map = new Map<string, typeof guests>();
    for (const guest of guests) {
      const name = guestTable(guest) ?? "Sem mesa definida";
      map.set(name, [...(map.get(name) ?? []), guest]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR", { numeric: true }));
  }, [guests]);

  const sectors = useMemo(() => {
    const map = new Map<string, number>();
    for (const guest of guests) {
      const name = guestCategory(guest) ?? "Sem setor definido";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [guests]);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["guests"] }),
      queryClient.invalidateQueries({ queryKey: ["invitations"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
      queryClient.invalidateQueries({ queryKey: ["audit_log"] }),
    ]);
  }

  async function createTable() {
    const name = newTable.trim();
    if (!name) return toast.error("Informe o nome da nova mesa.");
    if (tables.some(([existing]) => existing.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) {
      return toast.error("Já existe uma mesa com esse nome.");
    }
    setNewTable("");
    setAssignments((current) => ({ ...current, __newTable: name }));
    toast.success(`Mesa “${name}” preparada. Atribua convidados para salvá-la.`);
  }

  async function saveAssignment(guestId: string) {
    const label = (assignments[guestId] ?? "").trim() || null;
    setBusy(true);
    try {
      const { error } = await supabase.from("guests").update({ table_label: label }).eq("id", guestId);
      if (error) throw error;
      await refresh();
      toast.success("Mesa do convidado atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a mesa.");
    } finally {
      setBusy(false);
    }
  }

  async function renameTable() {
    const oldName = renameFrom;
    const nextName = renameTo.trim();
    if (!oldName || !nextName) return toast.error("Informe o novo nome da mesa.");
    if (tables.some(([name]) => name !== oldName && name.toLocaleLowerCase("pt-BR") === nextName.toLocaleLowerCase("pt-BR"))) {
      return toast.error("Já existe outra mesa com esse nome.");
    }
    setBusy(true);
    try {
      const guestIds = guests.filter((g) => guestTable(g) === oldName).map((g) => g.id);
      const invitationIds = [...new Set(guests.filter((g) => g.invitation.table_label === oldName).map((g) => g.invitation_id))];
      if (guestIds.length) {
        const { error } = await supabase.from("guests").update({ table_label: nextName }).in("id", guestIds);
        if (error) throw error;
      }
      if (invitationIds.length) {
        const { error } = await supabase.from("invitations").update({ table_label: nextName }).in("id", invitationIds);
        if (error) throw error;
      }
      await refresh();
      setRenameFrom(null);
      setRenameTo("");
      toast.success("Mesa renomeada. Os convidados foram mantidos.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível renomear a mesa.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteTable(name: string) {
    if (!window.confirm(`Excluir a mesa “${name}”? Os convidados NÃO serão excluídos; ficarão sem mesa.`)) return;
    setBusy(true);
    try {
      const guestIds = guests.filter((g) => g.table_label === name).map((g) => g.id);
      const invitationIds = [...new Set(guests.filter((g) => g.invitation.table_label === name).map((g) => g.invitation_id))];
      if (guestIds.length) {
        const { error } = await supabase.from("guests").update({ table_label: null }).in("id", guestIds);
        if (error) throw error;
      }
      if (invitationIds.length) {
        const { error } = await supabase.from("invitations").update({ table_label: null }).in("id", invitationIds);
        if (error) throw error;
      }
      await refresh();
      toast.success("Mesa excluída. Os convidados continuam cadastrados, sem mesa atribuída.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir a mesa.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace · Organização"
        title="Mesas e setores"
        description="Gerencie a distribuição dos convidados. Excluir uma mesa apenas remove a atribuição; nunca exclui pessoas."
      />
      {q.isPending ? <LoadingBlock /> : q.isError ? <ErrorBlock error={q.error} /> : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="Convidados" value={String(guests.length)} hint="Base atual" />
            <StatCard label="Mesas" value={String(tables.filter(([name]) => name !== "Sem mesa definida").length)} hint="Identificações encontradas" />
            <StatCard label="Setores" value={String(sectors.filter(([name]) => name !== "Sem setor definido").length)} hint="Categorias existentes" />
          </div>

          <section className="future-card mb-5 rounded-[24px] p-5">
            <h2 className="mb-3 flex items-center gap-2 font-serif text-2xl"><Plus size={19} /> Criar mesa</h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input value={newTable} maxLength={60} placeholder="Ex.: Mesa 10" onChange={(e) => setNewTable(e.target.value)} />
              <Button type="button" onClick={() => void createTable()} disabled={!newTable.trim()}><Plus size={16} className="mr-1" /> Preparar mesa</Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">A mesa passa a existir na distribuição quando você atribuir o primeiro convidado a ela.</p>
            {assignments.__newTable ? <p className="mt-2 text-sm font-medium">Nova mesa pronta para atribuição: {assignments.__newTable}</p> : null}
          </section>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="future-card rounded-[24px] p-5">
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><LayoutGrid size={19} /> Distribuição por mesa</h2>
              <div className="grid gap-4">
                {tables.map(([name, list]) => (
                  <article key={name} className="rounded-2xl border bg-white/60 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div><h3 className="font-semibold">{name}</h3><p className="text-xs text-muted-foreground">{list.length} pessoas</p></div>
                      {name !== "Sem mesa definida" ? <div className="flex gap-1">
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => { setRenameFrom(name); setRenameTo(name); }}><Pencil size={14} className="mr-1" /> Renomear</Button>
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => void deleteTable(name)}><Trash2 size={14} className="mr-1" /> Excluir</Button>
                      </div> : null}
                    </div>
                    <div className="grid gap-2">
                      {list.map((guest) => (
                        <div key={guest.id} className="grid gap-2 rounded-lg bg-background/80 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(120px,180px)_auto] sm:items-center">
                          <span className="min-w-0 text-sm">{guest.full_name}</span>
                          <Input aria-label={`Mesa de ${guest.full_name}`} value={assignments[guest.id] ?? guestTable(guest) ?? ""} placeholder="Sem mesa" maxLength={60} onChange={(e) => setAssignments((current) => ({ ...current, [guest.id]: e.target.value }))} />
                          <Button size="sm" variant="outline" disabled={busy || (assignments[guest.id] ?? guestTable(guest) ?? "") === (guestTable(guest) ?? "")} onClick={() => void saveAssignment(guest.id)}><Save size={14} className="mr-1" /> Salvar</Button>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="future-card rounded-[24px] p-5">
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><Users size={19} /> Distribuição por setor</h2>
              <div className="grid gap-3">
                {sectors.map(([name, count]) => (
                  <div key={name} className="rounded-2xl border bg-white/60 p-4">
                    <div className="flex justify-between gap-3"><span className="font-medium">{name}</span><span className="text-sm text-muted-foreground">{count} convidados</span></div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${guests.length ? (count / guests.length) * 100 : 0}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {renameFrom ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="rename-table-title" className="w-full max-w-md rounded-xl border bg-card p-5 shadow-xl">
            <h2 id="rename-table-title" className="font-serif text-xl">Renomear mesa</h2>
            <Input className="mt-4" value={renameTo} maxLength={60} onChange={(e) => setRenameTo(e.target.value)} />
            <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setRenameFrom(null)}>Cancelar</Button><Button disabled={busy || !renameTo.trim()} onClick={() => void renameTable()}>Salvar nome</Button></div>
          </section>
        </div>
      ) : null}
    </>
  );
}
