import "server-only";
import { db } from "../db";
import { DomainError } from "../errors";
import { randomToken, sha256 } from "../security/tokens";
import { reservationInputSchema } from "../validation/schemas";
import { Prisma, type ReservationStatus } from "@/generated/prisma/client";
import { lockInvitation } from "./guests";

/**
 * Reserva uma unidade de um presente.
 *
 * A baixa de estoque é um único UPDATE condicional (`quantityAvailable > 0`), executado
 * dentro da transação que também cria a reserva. O Postgres serializa as escritas na
 * mesma linha: duas pessoas disputando a última unidade nunca conseguem ambas — a
 * segunda encontra 0 linhas afetadas. O CHECK no banco impede estoque negativo.
 */
export async function createReservation(raw: unknown) {
  const input = reservationInputSchema.parse(raw);
  const token = randomToken();

  const result = await db.$transaction(async (tx) => {
    // Com convite, a reserva fica vinculada ao convidado; sem convite, vale o nome informado.
    const guest = input.invitationToken ? await lockInvitation(tx, input.invitationToken) : null;
    if (guest) {
      const duplicate = await tx.reservation.findFirst({ where: { guestId: guest.id, giftId: input.giftId, status: { in: ["ACTIVE", "RECEIVED"] } } });
      if (duplicate) throw new DomainError("DUPLICATE", "Você já reservou este presente. Consulte seu link privado ou fale com os noivos.");
    }
    const updated = await tx.$queryRaw<{ id: string; name: string }[]>`
      UPDATE "Gift"
         SET "quantityAvailable" = "quantityAvailable" - 1, "updatedAt" = now()
       WHERE "id" = ${input.giftId}
         AND "status" = 'PUBLISHED'
         AND "quantityAvailable" > 0
      RETURNING "id", "name"`;

    if (updated.length === 0) {
      const exists = await tx.gift.findFirst({
        where: { id: input.giftId, status: "PUBLISHED" },
        select: { id: true },
      });
      throw exists
        ? new DomainError("SOLD_OUT", "Que pena! Este presente acabou de ser reservado por outra pessoa.")
        : new DomainError("NOT_FOUND", "Este presente não está mais disponível.");
    }

    const reservation = await tx.reservation.create({
      data: {
        giftId: input.giftId,
        guestId: guest?.id ?? null,
        guestName: guest?.name ?? input.guestName,
        guestContact: input.guestContact,
        message: input.message,
        tokenHash: sha256(token),
      },
      select: { id: true, createdAt: true },
    });

    return { reservationId: reservation.id, giftName: updated[0].name, createdAt: reservation.createdAt };
  });

  return { ...result, token };
}

/** Libera a unidade de volta ao estoque — só se a reserva ainda estava ativa (idempotente). */
async function cancelWhere(where: Prisma.Sql) {
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ giftId: string }[]>`
      UPDATE "Reservation"
         SET "status" = 'CANCELLED', "cancelledAt" = now()
       WHERE ${where} AND "status" = 'ACTIVE'
      RETURNING "giftId"`;
    if (rows.length === 0) return false;
    await tx.$executeRaw`
      UPDATE "Gift"
         SET "quantityAvailable" = LEAST("quantityAvailable" + 1, "quantityTotal"), "updatedAt" = now()
       WHERE "id" = ${rows[0].giftId}`;
    return true;
  });
}

export async function cancelReservationByToken(token: string) {
  if (!isPlausibleToken(token)) throw new DomainError("NOT_FOUND", "Reserva não encontrada.");
  const ok = await cancelWhere(Prisma.sql`"tokenHash" = ${sha256(token)}`);
  if (!ok) throw new DomainError("NOT_ACTIVE", "Esta reserva não pode mais ser cancelada.");
}

export async function cancelReservationById(id: string) {
  const ok = await cancelWhere(Prisma.sql`"id" = ${id}`);
  if (!ok) throw new DomainError("NOT_ACTIVE", "Apenas reservas ativas podem ser canceladas.");
}

export async function markReservationReceived(id: string) {
  const { count } = await db.reservation.updateMany({
    where: { id, status: "ACTIVE" },
    data: { status: "RECEIVED", receivedAt: new Date() },
  });
  if (count === 0) throw new DomainError("NOT_ACTIVE", "Apenas reservas ativas podem ser marcadas como recebidas.");
}

export async function undoReservationReceived(id: string) {
  const { count } = await db.reservation.updateMany({
    where: { id, status: "RECEIVED" },
    data: { status: "ACTIVE", receivedAt: null },
  });
  if (count === 0) throw new DomainError("NOT_RECEIVED", "Esta reserva não está marcada como recebida.");
}

function isPlausibleToken(token: string) {
  return /^[A-Za-z0-9_-]{32,64}$/.test(token);
}

/** Consulta privada pelo convidado (link com token). */
export async function getReservationByToken(token: string) {
  if (!isPlausibleToken(token)) return null;
  return db.reservation.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      id: true,
      guestName: true,
      status: true,
      createdAt: true,
      cancelledAt: true,
      receivedAt: true,
      gift: { select: { name: true, category: true, imageId: true } },
    },
  });
}

export type ReservationFilters = {
  q?: string;
  status?: ReservationStatus | "ALL";
  giftId?: string;
};

export async function listReservations(filters: ReservationFilters = {}) {
  const q = filters.q?.trim();
  return db.reservation.findMany({
    where: {
      ...(filters.status && filters.status !== "ALL" ? { status: filters.status } : {}),
      ...(filters.giftId ? { giftId: filters.giftId } : {}),
      ...(q
        ? {
            OR: [
              { guestName: { contains: q, mode: "insensitive" } },
              { guestContact: { contains: q, mode: "insensitive" } },
              { gift: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      guestName: true,
      guestContact: true,
      message: true,
      status: true,
      createdAt: true,
      cancelledAt: true,
      receivedAt: true,
      gift: { select: { id: true, name: true, category: true } },
    },
  });
}
