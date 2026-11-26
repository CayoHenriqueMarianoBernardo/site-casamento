CREATE TABLE "Guest" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "contact" TEXT NOT NULL,
  "maxCompanions" INTEGER NOT NULL DEFAULT 0 CHECK ("maxCompanions" BETWEEN 0 AND 10),
  "inviteNonce" TEXT,
  "inviteHash" TEXT UNIQUE,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
ALTER TABLE "Rsvp" ADD COLUMN "guestId" TEXT UNIQUE REFERENCES "Guest"("id") ON DELETE CASCADE;
ALTER TABLE "Reservation" ADD COLUMN "guestId" TEXT REFERENCES "Guest"("id") ON DELETE SET NULL;
CREATE INDEX "Reservation_guestId_idx" ON "Reservation"("guestId");
-- A retry/double tap by the same invite cannot consume two units of the same gift.
CREATE UNIQUE INDEX "Reservation_guest_gift_committed" ON "Reservation"("guestId", "giftId")
  WHERE "guestId" IS NOT NULL AND "status" IN ('ACTIVE', 'RECEIVED');
