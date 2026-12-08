import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Field } from "@/components/panel/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { GuestWithInvitation, Invitation } from "@/lib/domain";
import { nameKey } from "@/lib/guest-import";

export function useInvalidateGuests() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["guests"] }),
      queryClient.invalidateQueries({ queryKey: ["invitations"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] }),
      queryClient.invalidateQueries({ queryKey: ["audit_log"] }),
    ]);
}

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Nomes digitados um por linha, sem linhas vazias. Recusa repetidos dentro do mesmo convite. */
function parseNames(text: string): string[] {
  const names = text
    .split("\n")
    .map((n) => n.replace(/\s+/g, " ").trim())
    .filter((n) => n !== "");
  const seen = new Set<string>();
  for (const n of names) {
    const key = nameKey(n);
    if (seen.has(key)) throw new Error(`"${n}" está repetido neste convite.`);
    seen.add(key);
  }
  return names;
}

export function AddGuestForm({
  invitation,
  members,
}: {
  invitation: Invitation;
  members: readonly GuestWithInvitation[];
}) {
  const invalidate = useInvalidateGuests();
  const [name, setName] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      const full_name = name.replace(/\s+/g, " ").trim();
      if (!full_name) throw new Error("Informe o nome da pessoa.");
      if (members.some((m) => nameKey(m.full_name) === nameKey(full_name))) {
        throw new Error(`"${full_name}" já está neste convite.`);
      }
      const position = members.reduce((max, m) => Math.max(max, m.position), 0) + 1;
      const { error } = await supabase
        .from("guests")
        .insert({ invitation_id: invitation.id, full_name, position, rsvp_status: "pending" });
      if (error) throw error;
    },
    onSuccess: async () => {
      setName("");
      await invalidate();
      toast.success("Pessoa adicionada como pendente.");
    },
    onError: (e) => toast.error(message(e, "Não foi possível adicionar.")),
  });

  return (
    <form
      className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <Field label="Adicionar pessoa a este convite" htmlFor="add-guest-name">
        <Input
          id="add-guest-name"
          value={name}
          maxLength={200}
          placeholder="Nome completo"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="outline" disabled={add.isPending || name.trim() === ""}>
        {add.isPending ? "Adicionando…" : "Adicionar"}
      </Button>
    </form>
  );
}

function ConfirmDelete({
  trigger,
  title,
  children,
  confirmLabel,
  pending,
  onConfirm,
}: {
  trigger: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" className="text-destructive" disabled={pending}>
          {pending ? "Removendo…" : trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="grid gap-2 text-sm text-muted-foreground">{children}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteGuestButton({
  guest,
  isLast,
  onDeleted,
}: {
  guest: GuestWithInvitation;
  isLast: boolean;
  onDeleted: () => void;
}) {
  const invalidate = useInvalidateGuests();
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("guests").delete().eq("id", guest.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      onDeleted();
      await invalidate();
      toast.success("Pessoa removida. A remoção ficou registrada na auditoria.");
    },
    onError: (e) => toast.error(message(e, "Não foi possível remover.")),
  });

  if (isLast) {
    return (
      <p className="text-xs text-muted-foreground">
        Esta é a única pessoa do convite. Para tirá-la da lista, remova o convite inteiro.
      </p>
    );
  }
  return (
    <ConfirmDelete
      trigger="Remover pessoa"
      title={`Remover ${guest.full_name}?`}
      confirmLabel="Remover pessoa"
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      <p>
        {guest.full_name} sai do convite {guest.invitation.number} ({guest.invitation.group_name}) e
        da contagem de convidados.
      </p>
      {guest.rsvp_status !== "pending" ? (
        <p className="font-medium text-destructive">
          Esta pessoa já respondeu ao RSVP. A resposta será apagada junto com o registro.
        </p>
      ) : null}
      <p>Esta ação não pode ser desfeita pelo painel.</p>
    </ConfirmDelete>
  );
}

export function DeleteInvitationButton({
  invitation,
  members,
  onDeleted,
}: {
  invitation: Invitation;
  members: readonly GuestWithInvitation[];
  onDeleted: () => void;
}) {
  const invalidate = useInvalidateGuests();
  const answered = members.filter((m) => m.rsvp_status !== "pending").length;
  const remove = useMutation({
    mutationFn: async () => {
      const guests = await supabase.from("guests").delete().eq("invitation_id", invitation.id);
      if (guests.error) throw guests.error;
      const { error } = await supabase.from("invitations").delete().eq("id", invitation.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      onDeleted();
      await invalidate();
      toast.success("Convite removido. A remoção ficou registrada na auditoria.");
    },
    onError: async (e) => {
      await invalidate();
      toast.error(message(e, "Não foi possível remover o convite."));
    },
  });

  return (
    <ConfirmDelete
      trigger="Remover convite"
      title={`Remover o convite ${invitation.number}?`}
      confirmLabel={`Remover convite e ${members.length} ${members.length === 1 ? "pessoa" : "pessoas"}`}
      pending={remove.isPending}
      onConfirm={() => remove.mutate()}
    >
      <p>
        O convite &ldquo;{invitation.group_name}&rdquo; e todas as pessoas dele serão removidos:{" "}
        {members.map((m) => m.full_name).join(", ")}.
      </p>
      {answered > 0 ? (
        <p className="font-medium text-destructive">
          {answered} {answered === 1 ? "pessoa já respondeu" : "pessoas já responderam"} ao RSVP. As
          respostas serão apagadas.
        </p>
      ) : null}
      <p>Esta ação não pode ser desfeita pelo painel.</p>
    </ConfirmDelete>
  );
}

export function NewInvitationDialog() {
  const invalidate = useInvalidateGuests();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState("");
  const [names, setNames] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      const group_name = group.replace(/\s+/g, " ").trim();
      if (!group_name) throw new Error("Informe o nome do grupo.");
      const people = parseNames(names);
      if (people.length === 0) throw new Error("Informe ao menos uma pessoa, uma por linha.");

      const last = await supabase
        .from("invitations")
        .select("number")
        .order("number", { ascending: false })
        .limit(1);
      if (last.error) throw last.error;
      const number = (last.data[0]?.number ?? 0) + 1;

      const created = await supabase
        .from("invitations")
        .insert({ number, group_name })
        .select("id")
        .single();
      if (created.error) throw created.error;

      const { error } = await supabase.from("guests").insert(
        people.map((full_name, index) => ({
          invitation_id: created.data.id,
          full_name,
          position: index + 1,
          rsvp_status: "pending" as const,
        })),
      );
      if (error) {
        // Sem pessoas o convite ficaria invisível na lista: desfaz a criação.
        await supabase.from("invitations").delete().eq("id", created.data.id);
        throw error;
      }
      return number;
    },
    onSuccess: async (number) => {
      setOpen(false);
      setGroup("");
      setNames("");
      await invalidate();
      toast.success(`Convite ${number} criado, com todos como pendentes.`);
    },
    onError: (e) => toast.error(message(e, "Não foi possível criar o convite.")),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Novo convite</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-medium">Novo convite</DialogTitle>
            <DialogDescription>
              O convite recebe o próximo número livre e todas as pessoas começam como pendentes.
              Isso altera o total em relação à lista oficial.
            </DialogDescription>
          </DialogHeader>
          <Field label="Nome do grupo" htmlFor="new-inv-group">
            <Input
              id="new-inv-group"
              value={group}
              maxLength={200}
              onChange={(e) => setGroup(e.target.value)}
            />
          </Field>
          <Field label="Pessoas do convite" htmlFor="new-inv-names" hint="Uma pessoa por linha.">
            <Textarea
              id="new-inv-names"
              rows={5}
              value={names}
              maxLength={4000}
              onChange={(e) => setNames(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Criando…" : "Criar convite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
