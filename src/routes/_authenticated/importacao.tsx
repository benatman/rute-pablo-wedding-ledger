import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useInvalidateGuests } from "@/components/panel/guest-admin";
import { ErrorBlock, LoadingBlock, PageHeader, StatCard } from "@/components/panel/ui";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EXPECTED_GUESTS,
  EXPECTED_INVITATIONS,
  findImportNotices,
  planChangeCount,
  planGuestImport,
  planSignature,
  validateGuestImport,
} from "@/lib/guest-import";
import { applyGuestImport } from "@/lib/guest-import-apply";
import { OFFICIAL_GUEST_LIST } from "@/lib/guest-list-official";
import { guestsQuery, invitationsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/importacao")({
  head: () => ({ meta: [{ title: "Importação da lista oficial — Painel dos Noivos" }] }),
  component: ImportPage,
});

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ImportPage() {
  const invitations = useQuery(invitationsQuery);
  const guests = useQuery(guestsQuery);
  const invalidate = useInvalidateGuests();
  const [reviewed, setReviewed] = useState(false);

  const validation = useMemo(() => validateGuestImport(OFFICIAL_GUEST_LIST), []);
  const notices = useMemo(() => findImportNotices(OFFICIAL_GUEST_LIST), []);
  const plan = useMemo(
    () =>
      invitations.data && guests.data
        ? planGuestImport(OFFICIAL_GUEST_LIST, invitations.data, guests.data)
        : null,
    [invitations.data, guests.data],
  );

  const run = useMutation({
    mutationFn: (signature: string) => applyGuestImport(OFFICIAL_GUEST_LIST, signature),
    onSuccess: async () => {
      setReviewed(false);
      await invalidate();
      toast.success("Importação concluída e registrada na auditoria.");
    },
    onError: async (e) => {
      setReviewed(false);
      await invalidate();
      toast.error(e instanceof Error ? e.message : "A importação falhou.");
    },
  });

  const homonyms = notices.filter((n) => n.kind === "homonym");
  const review = notices.filter((n) => n.kind !== "homonym");

  return (
    <>
      <PageHeader
        eyebrow="Convidados"
        title="Importação da lista oficial"
        description="Confira a prévia antes de gravar. A importação só cria o que falta, sempre como pendente, e nunca altera nem apaga respostas de RSVP já registradas."
        actions={
          <Button variant="outline" asChild>
            <Link to="/convidados">Ver convidados</Link>
          </Button>
        }
      />

      <div className="grid gap-10">
        <section aria-labelledby="validation-heading">
          <h2 id="validation-heading" className="mb-4 text-2xl">
            1. Validação da lista oficial
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Convites na lista"
              value={String(validation.invitations)}
              hint={`Esperado: exatamente ${EXPECTED_INVITATIONS}`}
              tone={validation.invitations === EXPECTED_INVITATIONS ? "olive" : "terracotta"}
            />
            <StatCard
              label="Pessoas na lista"
              value={String(validation.guests)}
              hint={`Esperado: exatamente ${EXPECTED_GUESTS}`}
              tone={validation.guests === EXPECTED_GUESTS ? "olive" : "terracotta"}
            />
          </div>
          {validation.ok ? (
            <p className="mt-3 text-sm text-primary">
              Lista válida: totais exatos, nenhum convite vazio, nenhum nome em branco e nenhuma
              pessoa repetida dentro do mesmo convite.
            </p>
          ) : (
            <div
              role="alert"
              className="mt-3 rounded-md border border-destructive/30 bg-terracotta-soft p-4 text-sm text-destructive"
            >
              <p className="font-semibold">A lista não pode ser importada:</p>
              <ul className="mt-1 list-disc pl-5">
                {validation.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            A lista traz apenas nome e convite. Categoria/idade e mesa não constam e ficam em
            branco; as confirmações do relatório antigo não são usadas.
          </p>
        </section>

        <section aria-labelledby="notices-heading">
          <h2 id="notices-heading" className="mb-4 text-2xl">
            2. Pontos para conferir
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-md border border-gold/50 bg-gold-soft p-4 text-sm text-gold-foreground">
              <h3 className="mb-2 text-lg">Nomes e grupos ambíguos ({review.length})</h3>
              {review.length === 0 ? (
                <p>Nenhum ponto encontrado.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5">
                  {review.map((n) => (
                    <li key={n.message}>{n.message}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-md border border-border bg-card p-4 text-sm text-muted-foreground">
              <h3 className="mb-2 text-lg text-foreground">
                Nomes iguais em convites diferentes ({homonyms.length})
              </h3>
              {homonyms.length === 0 ? (
                <p>Nenhum homônimo.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5">
                  {homonyms.map((n) => (
                    <li key={n.message}>{n.message}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Estes pontos não bloqueiam a importação: os nomes são gravados exatamente como estão na
            lista e podem ser corrigidos depois em Convidados.
          </p>
        </section>

        <section aria-labelledby="plan-heading">
          <h2 id="plan-heading" className="mb-4 text-2xl">
            3. Prévia do que será gravado
          </h2>
          {invitations.isError || guests.isError ? (
            <ErrorBlock error={invitations.error ?? guests.error} />
          ) : !plan ? (
            <LoadingBlock label="Comparando com o painel…" />
          ) : (
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Convites a criar"
                  value={String(plan.newInvitations.length)}
                  tone="gold"
                />
                <StatCard
                  label="Pessoas a criar"
                  value={String(
                    plan.newGuests.length +
                      plan.newInvitations.reduce((n, i) => n + i.guests.length, 0),
                  )}
                  hint="Todas como pendentes"
                  tone="gold"
                />
                <StatCard
                  label="Já no painel"
                  value={String(plan.keptGuests)}
                  hint="Ficam intocadas, com o RSVP preservado"
                  tone="olive"
                />
                <StatCard
                  label="Total após importar"
                  value={`${plan.projected.guests} / ${plan.projected.invitations}`}
                  hint="pessoas / convites"
                  tone={
                    plan.projected.guests === EXPECTED_GUESTS &&
                    plan.projected.invitations === EXPECTED_INVITATIONS
                      ? "olive"
                      : "terracotta"
                  }
                />
              </div>

              {plan.metadataFills.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {plural(plan.metadataFills.length, "campo vazio", "campos vazios")} de categoria
                  ou mesa{" "}
                  {plan.metadataFills.length === 1 ? "será preenchido" : "serão preenchidos"}.
                </p>
              ) : null}

              {plan.warnings.length > 0 || plan.extraGuests.length > 0 ? (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-terracotta-soft p-4 text-sm text-destructive"
                >
                  <p className="font-semibold">
                    Diferenças entre o painel e a lista oficial (nada disso é alterado pela
                    importação):
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {plan.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                    {plan.extraInvitations.map((i) => (
                      <li key={`i${i.number}`}>
                        Convite {i.number} &ldquo;{i.group_name}&rdquo; existe no painel e não está
                        na lista. Foi mantido.
                      </li>
                    ))}
                    {plan.extraGuests.map((g, index) => (
                      <li key={`g${index}`}>
                        {g.full_name} (convite {g.invitation_number}) existe no painel e não está na
                        lista. Foi mantida.
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="rounded-md border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Nº</TableHead>
                      <TableHead>Grupo</TableHead>
                      <TableHead>Pessoas</TableHead>
                      <TableHead className="w-28">Situação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {plan.rows.map((row) => {
                      const created = row.members.filter((m) => m.isNew).length;
                      return (
                        <TableRow key={row.number}>
                          <TableCell>{row.number}</TableCell>
                          <TableCell className="font-medium">{row.group_name}</TableCell>
                          <TableCell className="whitespace-normal">
                            {row.members.map((m, index) => (
                              <span
                                key={`${m.full_name}-${index}`}
                                className={
                                  m.isNew ? "font-semibold text-gold-foreground" : undefined
                                }
                              >
                                {index > 0 ? ", " : ""}
                                {m.full_name}
                                {m.isNew ? " (nova)" : ""}
                              </span>
                            ))}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.isNew
                              ? "Convite novo"
                              : created > 0
                                ? plural(created, "pessoa nova", "pessoas novas")
                                : "Sem alteração"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="confirm-heading">
          <h2 id="confirm-heading" className="mb-4 text-2xl">
            4. Confirmação
          </h2>
          {!plan ? null : !validation.ok ? (
            <p className="text-sm text-destructive">
              A importação está bloqueada até a lista ter exatamente {EXPECTED_INVITATIONS} convites
              e {EXPECTED_GUESTS} pessoas, sem erros.
            </p>
          ) : planChangeCount(plan) === 0 ? (
            <p className="rounded-md border border-primary/25 bg-olive-soft p-4 text-sm text-primary">
              Nada a importar: todas as pessoas e convites da lista oficial já estão no painel.
            </p>
          ) : (
            <div className="grid gap-4 rounded-md border border-border bg-card p-4">
              <label className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={reviewed}
                  onCheckedChange={(v) => setReviewed(v === true)}
                />
                <span>
                  Conferi a prévia e os pontos de atenção. Autorizo criar{" "}
                  {plural(plan.newInvitations.length, "convite", "convites")} e{" "}
                  {plural(
                    plan.newGuests.length +
                      plan.newInvitations.reduce((n, i) => n + i.guests.length, 0),
                    "pessoa",
                    "pessoas",
                  )}{" "}
                  como pendentes, sem alterar nenhuma resposta existente.
                </span>
              </label>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button className="justify-self-start" disabled={!reviewed || run.isPending}>
                    {run.isPending ? "Importando…" : "Importar lista oficial"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Gravar a lista oficial no painel?</AlertDialogTitle>
                    <AlertDialogDescription>
                      O painel ficará com {plan.projected.guests} pessoas em{" "}
                      {plan.projected.invitations} convites. Os registros novos entram como
                      pendentes e as {plan.keptGuests} pessoas já existentes não são alteradas. A
                      gravação fica registrada na auditoria.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => run.mutate(planSignature(plan))}>
                      Confirmar importação
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
