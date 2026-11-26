import { requireAdmin } from "@/server/auth/session";
import { Search } from "lucide-react";
import Link from "next/link";
import { ReservationActions } from "@/components/admin/reservation-actions";
import { PageHeader, RESERVATION_STATUS } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import { listReservations } from "@/server/services/reservations";

export const metadata = { title: "Reservas" };

export default async function ReservationsPage({ searchParams }: PageProps<"/admin/reservas">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = (["ACTIVE", "RECEIVED", "CANCELLED", "ALL"] as const).find((s) => s === sp.status) ?? "ALL";
  const reservations = await listReservations({ q, status });

  return (
    <>
      <PageHeader eyebrow="Lista de presentes" title="Reservas" description="Marque presentes como recebidos ou cancele reservas. Cancelar devolve a unidade para a lista do site." />

      <form className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px_auto]" role="search">
        <Input name="q" defaultValue={q} placeholder="Buscar por convidado, contato ou presente" aria-label="Buscar" />
        <NativeSelect name="status" defaultValue={status} aria-label="Status">
          <option value="ALL">Todos os status</option>
          <option value="ACTIVE">Ativas</option>
          <option value="RECEIVED">Recebidas</option>
          <option value="CANCELLED">Canceladas</option>
        </NativeSelect>
        <Button type="submit" variant="outline">
          <Search /> Filtrar
        </Button>
      </form>

      <p className="mb-3 text-xs uppercase tracking-[0.16em] text-ink-soft">{reservations.length} resultado(s)</p>

      {reservations.length === 0 ? (
        <p className="rounded-lg bg-white/60 p-10 text-center text-ink-soft ring-1 ring-olive/10">Nenhuma reserva encontrada.</p>
      ) : (
        <ul className="grid gap-3">
          {reservations.map((r) => (
            <li key={r.id} className="rounded-lg bg-white/70 p-4 shadow-soft ring-1 ring-olive/10" data-testid="admin-reservation-row">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/presentes/${r.gift.id}`} className="font-serif text-xl text-forest hover:underline">
                      {r.gift.name}
                    </Link>
                    <Badge variant={RESERVATION_STATUS[r.status].variant}>{RESERVATION_STATUS[r.status].label}</Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-ink">
                    {r.guestName} <span className="text-ink-soft">· {r.guestContact}</span>
                  </p>
                  <p className="text-xs text-ink-soft">
                    Reservado em {formatDateTime(r.createdAt)}
                    {r.receivedAt && ` · recebido em ${formatDateTime(r.receivedAt)}`}
                    {r.cancelledAt && ` · cancelado em ${formatDateTime(r.cancelledAt)}`}
                  </p>
                  {r.message && <p className="mt-1.5 text-sm italic text-ink-soft">“{r.message}”</p>}
                </div>
                <ReservationActions id={r.id} status={r.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
