ALTER TABLE "Reservation" DROP CONSTRAINT "Reservation_guestId_fkey";
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_guestId_fkey"
  FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Rsvp" DROP CONSTRAINT "Rsvp_guestId_fkey";
ALTER TABLE "Rsvp" ADD CONSTRAINT "Rsvp_guestId_fkey"
  FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
