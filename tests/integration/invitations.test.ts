import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { getInvitation, invitationToken, issueInvitation, revokeInvitation, saveGuest } from "@/server/services/guests";
import { createRsvp } from "@/server/services/rsvp";
import { createReservation } from "@/server/services/reservations";
import { getDashboardStats } from "@/server/services/dashboard";
import { DEFAULT_CONTENT } from "@/lib/defaults";
import { guest, makeGift, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

describe("convites e autorização pública", () => {
  it("cadastra, edita, gera, recupera, substitui e revoga convite", async () => {
    const g = await saveGuest({ name: "Ana teste", contact: "ana@example.com", maxCompanions: 2 });
    const first = await issueInvitation(g.id);
    const row = await db.guest.findUniqueOrThrow({ where: { id: g.id } });
    expect(invitationToken(g.id, row.inviteNonce!)).toBe(first);
    expect(row.inviteHash).not.toBe(first);
    await saveGuest({ name: "Ana editada", contact: "ana@example.com", maxCompanions: 1 }, g.id);
    expect((await getInvitation(first))?.name).toBe("Ana editada");
    const second = await issueInvitation(g.id);
    expect(await getInvitation(first)).toBeNull();
    expect(await getInvitation(second)).not.toBeNull();
    await revokeInvitation(g.id);
    expect(await getInvitation(second)).toBeNull();
  });

  it("revogação bloqueia RSVP e reserva diretamente no serviço, sem alterar estoque", async () => {
    const g = await guest();
    const gift = await makeGift(1);
    await revokeInvitation(g.guestId);
    await expect(createRsvp({ ...g, attending: "sim" })).rejects.toMatchObject({ code: "INVITATION" });
    await expect(createReservation({ ...g, giftId: gift.id })).rejects.toMatchObject({ code: "INVITATION" });
    expect((await db.gift.findUniqueOrThrow({ where: { id: gift.id } })).quantityAvailable).toBe(1);
    expect(await db.rsvp.count()).toBe(0);
  });

  it("token ausente, forjado e SQL injection não autorizam escrita", async () => {
    const g = await guest();
    for (const invitationToken of ["", "x".repeat(43), "' OR 1=1 --"]) {
      await expect(createRsvp({ ...g, invitationToken, attending: "sim" })).rejects.toThrow();
    }
    expect(await db.rsvp.count()).toBe(0);
  });

  it("RSVP é idempotente sob concorrência e respeita o limite no backend", async () => {
    const g = await guest(1, 1);
    await expect(createRsvp({ ...g, attending: "sim", companions: 2, companionNames: "Ana, Bia" })).rejects.toMatchObject({ code: "COMPANIONS" });
    await Promise.all(Array.from({ length: 8 }, () => createRsvp({ ...g, name: "Nome forjado", attending: "sim", companions: 1, companionNames: "Ana" })));
    expect(await db.rsvp.count()).toBe(1);
    expect((await db.rsvp.findFirstOrThrow()).name).toBe(g.name);
    expect((await getDashboardStats()).rsvp.people).toBe(2);
    await createRsvp({ ...g, attending: "nao" });
    expect((await getDashboardStats()).rsvp).toEqual({ confirmed: 0, people: 0, declined: 1 });
  });

  it("a mesma pessoa não reserva o mesmo presente duas vezes mesmo com estoque", async () => {
    const g = await guest();
    const gift = await makeGift(3);
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => createReservation({ ...g, giftId: gift.id })));
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect((await db.gift.findUniqueOrThrow({ where: { id: gift.id } })).quantityAvailable).toBe(2);
  });

  it("respeita prazo de RSVP e mantém histórico ao excluir convidado", async () => {
    const g = await guest();
    await db.siteContent.create({ data: { id: 1, ...DEFAULT_CONTENT, rsvpDeadline: new Date("2020-01-01T15:00:00Z") } });
    await expect(createRsvp({ ...g, attending: "sim" })).rejects.toMatchObject({ code: "DEADLINE" });
    const gift = await makeGift(1);
    await createReservation({ ...g, giftId: gift.id });
    await db.guest.delete({ where: { id: g.guestId } });
    expect(await getInvitation(g.invitationToken)).toBeNull();
    expect(await db.reservation.count()).toBe(1);
  });
});
