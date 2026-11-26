import "server-only";
import { db } from "../db";

export async function getDashboardStats() {
  const [giftAgg, giftCount, byStatus, rsvpAgg, rsvpDeclined, recent, byCategory] = await Promise.all([
    db.gift.aggregate({
      where: { status: { not: "ARCHIVED" } },
      _sum: { quantityTotal: true, quantityAvailable: true },
    }),
    db.gift.groupBy({ by: ["status"], _count: { _all: true } }),
    db.reservation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.rsvp.aggregate({ where: { attending: true }, _count: { _all: true }, _sum: { companions: true } }),
    db.rsvp.count({ where: { attending: false } }),
    db.reservation.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, guestName: true, status: true, createdAt: true, gift: { select: { name: true } } },
    }),
    db.gift.groupBy({
      by: ["category"],
      where: { status: { not: "ARCHIVED" } },
      _sum: { quantityTotal: true, quantityAvailable: true },
    }),
  ]);

  const reservation = { ACTIVE: 0, RECEIVED: 0, CANCELLED: 0 };
  for (const r of byStatus) reservation[r.status] = r._count._all;
  const gifts = { PUBLISHED: 0, HIDDEN: 0, ARCHIVED: 0 };
  for (const g of giftCount) gifts[g.status] = g._count._all;

  const totalUnits = giftAgg._sum.quantityTotal ?? 0;
  const availableUnits = giftAgg._sum.quantityAvailable ?? 0;

  return {
    gifts,
    totalUnits,
    availableUnits,
    reservedUnits: totalUnits - availableUnits,
    reservation,
    rsvp: {
      confirmed: rsvpAgg._count._all,
      people: rsvpAgg._count._all + (rsvpAgg._sum.companions ?? 0),
      declined: rsvpDeclined,
    },
    recent,
    byCategory: byCategory.map((c) => ({
      category: c.category,
      total: c._sum.quantityTotal ?? 0,
      reserved: (c._sum.quantityTotal ?? 0) - (c._sum.quantityAvailable ?? 0),
    })),
  };
}
