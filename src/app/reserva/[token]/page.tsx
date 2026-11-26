import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeafDivider, Monogram } from "@/components/botanical/ornaments";
import { GiftVisual } from "@/components/site/gift-visual";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { getSiteContent } from "@/server/services/content";
import { getReservationByToken } from "@/server/services/reservations";
import { CATEGORY_LABELS } from "@/server/validation/schemas";
import { CancelReservationForm } from "./cancel-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sua reserva", robots: { index: false, follow: false } };

const STATUS = {
  ACTIVE: { label: "Reserva ativa", variant: "olive" as const, text: "Este presente está separado para você." },
  RECEIVED: { label: "Presente recebido", variant: "gold" as const, text: "Os noivos já confirmaram o recebimento. Muito obrigado!" },
  CANCELLED: { label: "Reserva cancelada", variant: "muted" as const, text: "Esta reserva foi cancelada e o presente voltou para a lista." },
};

export default async function ReservationPage({ params }: PageProps<"/reserva/[token]">) {
  const { token } = await params;
  const [reservation, content] = await Promise.all([getReservationByToken(token), getSiteContent()]);
  if (!reservation) notFound();
  const status = STATUS[reservation.status];

  return (
    <main className="paper flex min-h-[100svh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-lg">
        <div className="text-center">
          <Link href="/" className="inline-block text-forest" aria-label="Voltar ao site">
            <Monogram a={content.partnerOneName} b={content.partnerTwoName} />
          </Link>
          <p className="eyebrow mt-4 text-olive">Sua reserva</p>
          <h1 className="mt-2 text-4xl text-forest sm:text-5xl">Olá, {reservation.guestName.split(" ")[0]}</h1>
          <LeafDivider className="mt-5" />
        </div>

        <article className="mt-10 overflow-hidden rounded-sm bg-linen shadow-lift ring-1 ring-olive/10" data-testid="reservation-detail">
          <GiftVisual
            imageId={reservation.gift.imageId}
            name={reservation.gift.name}
            category={reservation.gift.category}
            className="aspect-[16/9]"
            sizes="512px"
          />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={status.variant} data-testid="reservation-status">
                {status.label}
              </Badge>
              <Badge>{CATEGORY_LABELS[reservation.gift.category]}</Badge>
            </div>
            <h2 className="mt-4 text-3xl text-forest">{reservation.gift.name}</h2>
            <p className="mt-2 text-ink-soft">{status.text}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-olive/15 pt-5 text-sm">
              <div>
                <dt className="eyebrow text-[0.6rem] text-olive">Reservado em</dt>
                <dd className="mt-1 text-ink">{formatDateTime(reservation.createdAt)}</dd>
              </div>
              {reservation.cancelledAt && (
                <div>
                  <dt className="eyebrow text-[0.6rem] text-olive">Cancelado em</dt>
                  <dd className="mt-1 text-ink">{formatDateTime(reservation.cancelledAt)}</dd>
                </div>
              )}
              {reservation.receivedAt && (
                <div>
                  <dt className="eyebrow text-[0.6rem] text-olive">Recebido em</dt>
                  <dd className="mt-1 text-ink">{formatDateTime(reservation.receivedAt)}</dd>
                </div>
              )}
            </dl>
            {reservation.status === "ACTIVE" && <CancelReservationForm token={token} />}
          </div>
        </article>

        <p className="mt-8 text-center">
          <Link href="/#presentes" className="text-sm text-olive underline-offset-4 hover:underline">
            Voltar à lista de presentes
          </Link>
        </p>
      </div>
    </main>
  );
}
