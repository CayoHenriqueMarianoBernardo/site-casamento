import "server-only";
import { db } from "../db";
import { DomainError } from "../errors";
import type { GiftInput } from "../validation/schemas";
import type { GiftCategory, GiftStatus } from "@/generated/prisma/client";

const publicSelect = {
  id: true,
  name: true,
  description: true,
  category: true,
  quantityTotal: true,
  quantityAvailable: true,
  priceCents: true,
  imageId: true,
  isDemo: true,
} as const;

/** Catálogo público: apenas presentes publicados, sem nenhum dado de convidado. */
export function listPublicGifts() {
  return db.gift.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: publicSelect,
  });
}

export type PublicGift = Awaited<ReturnType<typeof listPublicGifts>>[number];

export async function listAdminGifts(filter: { status?: GiftStatus | "ALL"; category?: GiftCategory; q?: string } = {}) {
  const q = filter.q?.trim();
  const gifts = await db.gift.findMany({
    where: {
      ...(filter.status === "ALL" ? {} : filter.status ? { status: filter.status } : { status: { not: "ARCHIVED" } }),
      ...(filter.category ? { category: filter.category } : {}),
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { reservations: true } } },
  });
  return gifts;
}

export function getGift(id: string) {
  return db.gift.findUnique({
    where: { id },
    include: {
      reservations: {
        orderBy: { createdAt: "desc" },
        select: { id: true, guestName: true, guestContact: true, status: true, createdAt: true, message: true },
      },
    },
  });
}

export async function createGift(input: GiftInput, imageId: string | null) {
  return db.gift.create({
    data: {
      name: input.name,
      description: input.description,
      category: input.category,
      quantityTotal: input.quantityTotal,
      quantityAvailable: input.quantityTotal,
      priceCents: input.price,
      status: input.status,
      sortOrder: input.sortOrder,
      imageId,
    },
  });
}

/**
 * Atualiza um presente. A quantidade total nunca pode ficar abaixo das unidades já
 * comprometidas (reservas ativas + recebidas); o disponível é recalculado sob lock da linha.
 */
export async function updateGift(id: string, input: GiftInput, image: { imageId: string | null } | undefined) {
  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ quantityTotal: number; quantityAvailable: number; status: GiftStatus }[]>`
      SELECT "quantityTotal", "quantityAvailable", "status" FROM "Gift" WHERE "id" = ${id} FOR UPDATE`;
    if (locked.length === 0) throw new DomainError("NOT_FOUND", "Presente não encontrado.");
    const committed = locked[0].quantityTotal - locked[0].quantityAvailable;
    if (input.quantityTotal < committed) {
      throw new DomainError(
        "QUANTITY_BELOW_RESERVED",
        `Já existem ${committed} unidade(s) reservada(s). A quantidade total não pode ser menor que isso.`,
      );
    }
    return tx.gift.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        category: input.category,
        quantityTotal: input.quantityTotal,
        quantityAvailable: input.quantityTotal - committed,
        priceCents: input.price,
        // um presente arquivado continua arquivado até ser restaurado explicitamente
        status: locked[0].status === "ARCHIVED" ? "ARCHIVED" : input.status,
        sortOrder: input.sortOrder,
        ...(image ? { imageId: image.imageId } : {}),
      },
    });
  });
}

export async function setGiftStatus(id: string, status: GiftStatus) {
  await db.gift.update({ where: { id }, data: { status } });
}

/**
 * Exclusão definitiva só é permitida sem nenhum histórico de reserva.
 * Com histórico, o presente deve ser arquivado (preserva os registros dos convidados).
 */
export async function deleteGift(id: string) {
  return db.$transaction(async (tx) => {
    const count = await tx.reservation.count({ where: { giftId: id } });
    if (count > 0) {
      throw new DomainError(
        "HAS_RESERVATIONS",
        "Este presente possui reservas registradas e não pode ser excluído. Arquive-o para ocultá-lo do site.",
      );
    }
    await tx.gift.delete({ where: { id } });
  });
}
