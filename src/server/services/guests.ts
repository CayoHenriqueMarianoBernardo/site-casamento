import "server-only";
import { createHmac } from "node:crypto";
import { db } from "../db";
import { env } from "../env";
import { DomainError } from "../errors";
import { randomToken, sha256 } from "../security/tokens";
import { guestInputSchema } from "../validation/schemas";
import type { Prisma } from "@/generated/prisma/client";

// The server can recover a link for copying after reload without persisting its bearer token.
export function invitationToken(id: string, nonce: string) {
  return createHmac("sha256", env().SESSION_SECRET).update(`nosso-dia:invite:${id}:${nonce}`).digest("base64url");
}

export async function saveGuest(raw: unknown, id?: string) {
  const input = guestInputSchema.parse(raw);
  if (!id) return db.guest.create({ data: input });
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Guest" WHERE "id" = ${id} FOR UPDATE`;
    const rsvp = await tx.rsvp.findUnique({ where: { guestId: id } });
    if (rsvp && rsvp.companions > input.maxCompanions) {
      throw new DomainError("COMPANIONS", "A resposta existente excede o novo limite. Ajuste a confirmação primeiro.");
    }
    if (rsvp) await tx.rsvp.update({ where: { id: rsvp.id }, data: { name: input.name, contact: input.contact } });
    return tx.guest.update({ where: { id }, data: input });
  });
}

export async function issueInvitation(id: string) {
  const nonce = randomToken();
  const token = invitationToken(id, nonce);
  await db.guest.update({ where: { id }, data: { inviteNonce: nonce, inviteHash: sha256(token), revokedAt: null } });
  return token;
}

export async function revokeInvitation(id: string) {
  await db.guest.update({ where: { id }, data: { revokedAt: new Date(), inviteHash: null, inviteNonce: null } });
}

export async function getInvitation(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return db.guest.findFirst({
    where: { inviteHash: sha256(token), revokedAt: null },
    select: { id: true, name: true, maxCompanions: true, rsvp: { select: { attending: true, contact: true, companions: true, companionNames: true, message: true } } },
  });
}

/** Lock shared by guest mutations, issue/revoke/delete and public writes: revocation is atomic. */
export async function lockInvitation(tx: Prisma.TransactionClient, token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new DomainError("INVITATION", "Acesse seu convite individual válido para continuar.");
  const [guest] = await tx.$queryRaw<{ id: string; name: string; contact: string; maxCompanions: number }[]>`
    SELECT "id", "name", "contact", "maxCompanions" FROM "Guest"
    WHERE "inviteHash" = ${sha256(token)} AND "revokedAt" IS NULL FOR UPDATE`;
  if (!guest) throw new DomainError("INVITATION", "Este convite foi revogado ou não está disponível. Fale com os noivos.");
  return guest;
}

export async function listGuests(q = "") {
  return db.guest.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { contact: { contains: q, mode: "insensitive" } }] } : {},
    include: { rsvp: true }, orderBy: { createdAt: "desc" },
  });
}
