import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gift, PackageCheck, Search, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, StatCard } from "@/components/panel/ui";
import { formatCents } from "@/lib/format";
import { giftCategoriesQuery, giftsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/presentes")({ component: GiftsPage });

function GiftsPage() {
  const gifts = useQuery(giftsQuery);
  const categories = useQuery(giftCategoriesQuery);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  // O catálogo público é composto somente por presentes marcados como disponíveis.
  // A tela é somente leitura: não altera presentes, pedidos ou pagamentos.
  const available = useMemo(
    () => (gifts.data ?? []).filter((gift) => gift.is_available === true),
    [gifts.data],
  );
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return available.filter((gift) => {
      const categoryName = categories.data?.find((item) => item.id === gift.category_id)?.name ?? "";
      const matchesCategory = category === "all" || gift.category_id === category;
      const matchesSearch =
        !term ||
        gift.name.toLocaleLowerCase("pt-BR").includes(term) ||
        (gift.description ?? "").toLocaleLowerCase("pt-BR").includes(term) ||
        categoryName.toLocaleLowerCase("pt-BR").includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [available, categories.data, category, search]);
  const catalogValue = useMemo(
    () => available.reduce((sum, gift) => sum + gift.price_cents, 0),
    [available],
  );

  return (
    <>
      <PageHeader
        eyebrow="Workspace · Catálogo conectado"
        title="Lista de presentes"
        description="Catálogo consultado diretamente no Supabase. A tela exibe os presentes disponíveis no site dos convidados e não altera compras ou pagamentos."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              void gifts.refetch();
              void categories.refetch();
            }}
            disabled={gifts.isFetching || categories.isFetching}
          >
            <RefreshCw className="mr-2 size-4" /> Atualizar catálogo
          </Button>
        }
      />

      {gifts.isPending || categories.isPending ? (
        <LoadingBlock label="Carregando presentes do catálogo…" />
      ) : gifts.isError ? (
        <ErrorBlock error={gifts.error} />
      ) : categories.isError ? (
        <ErrorBlock error={categories.error} />
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="Presentes publicados" value={String(available.length)} hint="Disponíveis no site dos convidados" />
            <StatCard label="Categorias" value={String(new Set(available.map((gift) => gift.category_id).filter(Boolean)).size)} hint="Com presentes disponíveis" />
            <StatCard label="Valor do catálogo" value={formatCents(catalogValue)} hint="Soma dos valores dos presentes disponíveis" />
          </div>

          <div className="mb-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_240px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar presente, descrição ou categoria…"
                aria-label="Buscar presentes"
                className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filtrar por categoria"
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Todas as categorias</option>
              {categories.data.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title={available.length === 0 ? "Nenhum presente disponível" : "Nenhum resultado encontrado"}>
              {available.length === 0
                ? "Não há presentes marcados como disponíveis no catálogo do Supabase."
                : "Tente alterar a busca ou selecionar outra categoria."}
            </EmptyState>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Exibindo {filtered.length} de {available.length} presentes disponíveis</span>
                <span>Somente leitura</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((gift) => {
                  const giftCategory = categories.data.find((item) => item.id === gift.category_id);
                  return (
                    <article key={gift.id} className="future-card overflow-hidden rounded-[22px] border border-border/70 bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                      {gift.image_url ? (
                        <img src={gift.image_url} alt={gift.name} loading="lazy" className="h-44 w-full object-cover" />
                      ) : (
                        <div className="grid h-36 place-items-center bg-gold-soft/50">
                          <Gift size={36} className="text-gold" />
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-semibold text-foreground">{gift.name}</h2>
                          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">Disponível</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{giftCategory?.name ?? "Sem categoria"}</p>
                        <p className="mt-3 font-serif text-2xl text-foreground">{formatCents(gift.price_cents)}</p>
                        {gift.description && <p className="mt-2 text-xs leading-5 text-muted-foreground">{gift.description}</p>}
                        <p className="mt-3 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                          <PackageCheck size={12} />
                          {gift.allow_partial ? "Permite contribuição parcial" : "Valor integral"}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
