import { db } from "@/server/db";
import { issueInvitation, saveGuest } from "@/server/services/guests";

export async function resetDb() {
  await db.$executeRawUnsafe(
    `TRUNCATE "Guest", "Reservation", "Gift", "Media", "Rsvp", "SiteContent", "TimelineEvent", "GalleryImage", "AdminSession", "AdminUser", "RateLimit" RESTART IDENTITY CASCADE`,
  );
}

export function makeGift(quantity: number, extra: Partial<{ status: "PUBLISHED" | "HIDDEN" | "ARCHIVED"; name: string }> = {}) {
  return db.gift.create({
    data: {
      name: extra.name ?? `Presente ${Math.random().toString(36).slice(2, 7)}`,
      category: "COZINHA",
      quantityTotal: quantity,
      quantityAvailable: quantity,
      status: extra.status ?? "PUBLISHED",
    },
  });
}

export async function guest(n = 1, maxCompanions = 3) {
  const name = `Convidado ${n}`;
  const contact = `convidado${n}@example.com`;
  const record = await saveGuest({ name, contact, maxCompanions });
  return { guestName: name, guestContact: contact, name, contact, invitationToken: await issueInvitation(record.id), guestId: record.id };
}
