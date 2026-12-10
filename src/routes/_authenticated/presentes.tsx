import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gift, PackageCheck } from "lucide-react";
import { PageHeader, LoadingBlock, ErrorBlock, StatCard } from "@/components/panel/ui";
import { giftsQuery, giftCategoriesQuery } from "@/lib/queries";
import { formatCents } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/presentes")({ component: GiftsPage });
function GiftsPage(){
 const gifts=useQuery(giftsQuery),cats=useQuery(giftCategoriesQuery);
 // O painel deve espelhar exclusivamente os presentes publicados no site dos convidados.
 // O filtro local protege a tela mesmo se uma resposta antiga/cacheada trouxer itens inativos.
 const rows=(gifts.data??[]).filter(g=>g.is_available===true);
 const total=useMemo(()=>rows.reduce((s,g)=>s+g.price_cents,0),[rows]);
 return <><PageHeader eyebrow="Workspace · Lista de presentes" title="Presentes & contribuições" description="Catálogo sincronizado com os presentes disponíveis no site dos convidados."/>
 {gifts.isPending||cats.isPending?<LoadingBlock/>:gifts.isError?<ErrorBlock error={gifts.error}/>:cats.isError?<ErrorBlock error={cats.error}/>:<>
 <div className="mb-6 grid gap-3 sm:grid-cols-3"><StatCard label="Presentes no site" value={String(rows.length)} hint="Mesmo catálogo dos convidados"/><StatCard label="Disponíveis" value={String(rows.length)} hint="Visíveis para seleção"/><StatCard label="Valor do catálogo" value={formatCents(total)} hint="Soma dos 52 presentes publicados"/></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map(g=>{const cat=cats.data?.find(c=>c.id===g.category_id);return <article key={g.id} className="future-card overflow-hidden rounded-[22px] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">{g.image_url?<img src={g.image_url} alt="" className="h-40 w-full object-cover"/>:<div className="grid h-32 place-items-center bg-gold-soft/50"><Gift size={34} className="text-gold"/></div>}<div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{g.name}</h3><span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] text-primary">Disponível</span></div><p className="mt-1 text-xs text-muted-foreground">{cat?.name??"Sem categoria"}</p><p className="mt-3 font-serif text-2xl">{formatCents(g.price_cents)}</p>{g.description&&<p className="mt-2 text-xs leading-5 text-muted-foreground">{g.description}</p>}<p className="mt-3 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><PackageCheck size={12}/>{g.price_cents > 100_000 ? "Permite contribuição parcial" : "Valor integral"}</p></div></article>})}</div>
 </>}</>;
}