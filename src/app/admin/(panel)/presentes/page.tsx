import { requireAdmin } from "@/server/auth/session";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { GIFT_STATUS, Notice, PageHeader } from "@/components/admin/ui";
import { GiftVisual } from "@/components/site/gift-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { formatBRL } from "@/lib/utils";
import { listAdminGifts } from "@/server/services/gifts";
import { CATEGORY_LABELS, GIFT_CATEGORIES } from "@/server/validation/schemas";

export const metadata = { title: "Presentes" };

export default async function GiftsAdminPage({ searchParams }: PageProps<"/admin/presentes">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = (["PUBLISHED", "HIDDEN", "ARCHIVED", "ALL"] as const).find((s) => s === sp.status) ?? "ALL";
  const category = GIFT_CATEGORIES.find((c) => c === sp.categoria);
  const gifts = await listAdminGifts({ q, status, category });

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Presentes"
        description="Cadastre, publique, oculte ou arquive itens. A quantidade disponível é controlada automaticamente pelas reservas."
        actions={
          <Button asChild>
            <Link href="/admin/presentes/novo">
              <Plus /> Novo presente
            </Link>
          </Button>
        }
      />
      {sp.excluido && (
        <div className="mb-6">
          <Notice>Presente excluído.</Notice>
        </div>
      )}

      <form className="mb-6 grid gap-3 sm:grid-cols-[1fr_180px_200px_auto]" role="search">
        <Input name="q" defaultValue={q} placeholder="Buscar por nome" aria-label="Buscar por nome" />
        <NativeSelect name="status" defaultValue={status} aria-label="Status">
          <option value="ALL">Ativos (todos)</option>
          <option value="PUBLISHED">Publicados</option>
          <option value="HIDDEN">Ocultos</option>
          <option value="ARCHIVED">Arquivados</option>
        </NativeSelect>
        <NativeSelect name="categoria" defaultValue={category ?? ""} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {GIFT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline">
          <Search /> Filtrar
        </Button>
      </form>

      {gifts.length === 0 ? (
        <p className="rounded-lg bg-white/60 p-10 text-center text-ink-soft ring-1 ring-olive/10">Nenhum presente encontrado.</p>
      ) : (
        <ul className="grid gap-3">
          {gifts.map((g) => (
            <li key={g.id}>
              <Link
                href={`/admin/presentes/${g.id}`}
                className="group flex items-center gap-4 rounded-lg bg-white/70 p-3 shadow-soft ring-1 ring-olive/10 transition hover:ring-olive/40"
                data-testid="admin-gift-row"
              >
                <GiftVisual imageId={g.imageId} name={g.name} category={g.category} className="size-16 shrink-0 rounded-md [&_svg]:size-7" sizes="64px" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-serif text-xl text-forest">{g.name}</p>
                    <Badge variant={GIFT_STATUS[g.status].variant}>{GIFT_STATUS[g.status].label}</Badge>
                    {g.isDemo && <Badge variant="gold">Teste</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {CATEGORY_LABELS[g.category]}
                    {g.priceCents !== null && ` · ${formatBRL(g.priceCents)}`} · {g._count.reservations} reserva(s) no histórico
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-2xl text-olive">
                    {g.quantityAvailable}
                    <span className="text-base text-ink-soft">/{g.quantityTotal}</span>
                  </p>
                  <p className="text-[0.6rem] uppercase tracking-[0.16em] text-ink-soft">disponíveis</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
