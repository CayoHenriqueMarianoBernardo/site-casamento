import { requireAdmin } from "@/server/auth/session";
import { Archive, ArchiveRestore, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setGiftStatusAction } from "@/app/actions/admin";
import { DeleteGiftButton } from "@/components/admin/delete-gift-button";
import { GiftForm } from "@/components/admin/gift-form";
import { ReservationActions } from "@/components/admin/reservation-actions";
import { GIFT_STATUS, Notice, PageHeader, Panel, RESERVATION_STATUS } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { getGift } from "@/server/services/gifts";

export const metadata = { title: "Editar presente" };

export default async function EditGiftPage({ params, searchParams }: PageProps<"/admin/presentes/[id]">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const gift = await getGift(id);
  if (!gift) notFound();

  return (
    <>
      <Link href="/admin/presentes" className="text-sm text-olive hover:underline">
        ← Presentes
      </Link>
      <PageHeader
        title={gift.name}
        actions={
          <>
            <Badge variant={GIFT_STATUS[gift.status].variant} className="self-center">
              {GIFT_STATUS[gift.status].label}
            </Badge>
            {gift.status !== "ARCHIVED" && (
              <form action={setGiftStatusAction}>
                <input type="hidden" name="id" value={gift.id} />
                <input type="hidden" name="status" value={gift.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED"} />
                <Button variant="outline" size="sm" type="submit">
                  {gift.status === "PUBLISHED" ? <EyeOff /> : <Eye />} {gift.status === "PUBLISHED" ? "Ocultar" : "Publicar"}
                </Button>
              </form>
            )}
            <form action={setGiftStatusAction}>
              <input type="hidden" name="id" value={gift.id} />
              <input type="hidden" name="status" value={gift.status === "ARCHIVED" ? "HIDDEN" : "ARCHIVED"} />
              <Button variant="outline" size="sm" type="submit">
                {gift.status === "ARCHIVED" ? <ArchiveRestore /> : <Archive />} {gift.status === "ARCHIVED" ? "Restaurar" : "Arquivar"}
              </Button>
            </form>
            {gift.reservations.length === 0 && <DeleteGiftButton id={gift.id} />}
          </>
        }
      />
      {sp.salvo && (
        <div className="mb-6">
          <Notice>Presente salvo. As alterações já aparecem no site.</Notice>
        </div>
      )}
      {gift.status === "ARCHIVED" && (
        <div className="mb-6">
          <Notice tone="error">Este presente está arquivado e não aparece no site. Restaure-o para voltar a exibi-lo.</Notice>
        </div>
      )}

      <GiftForm gift={gift} />

      <Panel className="mt-6" title="Reservas deste presente" description="Histórico completo — inclusive reservas canceladas.">
        {gift.reservations.length === 0 ? (
          <p className="text-sm text-ink-soft">Nenhuma reserva até agora.</p>
        ) : (
          <ul className="divide-y divide-olive/10">
            {gift.reservations.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-forest">
                    {r.guestName} <span className="font-normal text-ink-soft">· {r.guestContact}</span>
                  </p>
                  <p className="text-xs text-ink-soft">{formatDateTime(r.createdAt)}</p>
                  {r.message && <p className="mt-1 text-sm italic text-ink-soft">“{r.message}”</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={RESERVATION_STATUS[r.status].variant}>{RESERVATION_STATUS[r.status].label}</Badge>
                  <ReservationActions id={r.id} status={r.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
