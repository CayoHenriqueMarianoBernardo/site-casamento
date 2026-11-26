import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { DomainError } from "@/server/errors";
import { sha256 } from "@/server/security/tokens";
import { deleteGift, listPublicGifts, updateGift } from "@/server/services/gifts";
import {
  cancelReservationById,
  cancelReservationByToken,
  createReservation,
  getReservationByToken,
  markReservationReceived,
} from "@/server/services/reservations";
import { guest, makeGift, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

const available = async (id: string) => (await db.gift.findUniqueOrThrow({ where: { id } })).quantityAvailable;

describe("reserva de presentes", () => {
  it("reserva uma unidade, guarda apenas o hash do token e permite consulta", async () => {
    const gift = await makeGift(2);
    const r = await createReservation({ giftId: gift.id, ...await guest() });

    expect(await available(gift.id)).toBe(1);
    const row = await db.reservation.findUniqueOrThrow({ where: { id: r.reservationId } });
    expect(row.tokenHash).toBe(sha256(r.token));
    expect(row.tokenHash).not.toContain(r.token);
    expect(row.createdAt).toBeInstanceOf(Date);

    const lookup = await getReservationByToken(r.token);
    expect(lookup?.status).toBe("ACTIVE");
    expect(lookup?.gift.name).toBe(gift.name);
  });

  it("nunca reserva a última unidade duas vezes sob concorrência", async () => {
    const gift = await makeGift(1);
    const results = await Promise.allSettled(
      Array.from({ length: 25 }, async (_, i) => createReservation({ giftId: gift.id, ...await guest(i) })),
    );
    const ok = results.filter((r) => r.status === "fulfilled");
    const soldOut = results.filter((r) => r.status === "rejected" && (r.reason as DomainError).code === "SOLD_OUT");
    expect(ok).toHaveLength(1);
    expect(soldOut).toHaveLength(24);
    expect(await available(gift.id)).toBe(0);
    expect(await db.reservation.count({ where: { giftId: gift.id } })).toBe(1);
  });

  it("respeita o estoque com várias unidades e muitas requisições simultâneas", async () => {
    const gift = await makeGift(3);
    const results = await Promise.allSettled(
      Array.from({ length: 30 }, async (_, i) => createReservation({ giftId: gift.id, ...await guest(i) })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(await available(gift.id)).toBe(0);
  });

  it("o banco rejeita estoque negativo mesmo fora do serviço", async () => {
    const gift = await makeGift(1);
    await expect(db.gift.update({ where: { id: gift.id }, data: { quantityAvailable: -1 } })).rejects.toThrow();
    await expect(db.gift.update({ where: { id: gift.id }, data: { quantityAvailable: 5 } })).rejects.toThrow();
  });

  it("não reserva presentes ocultos ou arquivados", async () => {
    const hidden = await makeGift(1, { status: "HIDDEN" });
    const archived = await makeGift(1, { status: "ARCHIVED" });
    await expect(createReservation({ giftId: hidden.id, ...await guest() })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(createReservation({ giftId: archived.id, ...await guest() })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await available(hidden.id)).toBe(1);
  });

  it("valida os dados no servidor", async () => {
    const gift = await makeGift(1);
    await expect(createReservation({ giftId: gift.id, guestName: "", guestContact: "x" })).rejects.toThrow();
    await expect(createReservation({ giftId: gift.id, guestName: "Ana", guestContact: "nao-e-contato" })).rejects.toThrow();
    await expect(createReservation({ giftId: gift.id, ...await guest(), website: "spam" })).rejects.toThrow();
    expect(await available(gift.id)).toBe(1);
  });
});

describe("cancelamento", () => {
  it("cancelar pelo token libera a unidade", async () => {
    const gift = await makeGift(1);
    const r = await createReservation({ giftId: gift.id, ...await guest() });
    expect(await available(gift.id)).toBe(0);
    await cancelReservationByToken(r.token);
    expect(await available(gift.id)).toBe(1);
    expect((await getReservationByToken(r.token))?.status).toBe("CANCELLED");
  });

  it("cancelamentos simultâneos liberam a unidade uma única vez", async () => {
    const gift = await makeGift(2);
    const a = await createReservation({ giftId: gift.id, ...await guest(1) });
    await createReservation({ giftId: gift.id, ...await guest(2) });
    const results = await Promise.allSettled(Array.from({ length: 10 }, () => cancelReservationByToken(a.token)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await available(gift.id)).toBe(1);
  });

  it("token inválido ou desconhecido não cancela nada", async () => {
    const gift = await makeGift(1);
    await createReservation({ giftId: gift.id, ...await guest() });
    await expect(cancelReservationByToken("curto")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(cancelReservationByToken("A".repeat(43))).rejects.toMatchObject({ code: "NOT_ACTIVE" });
    expect(await available(gift.id)).toBe(0);
  });

  it("presente recebido não pode ser cancelado nem devolve estoque", async () => {
    const gift = await makeGift(1);
    const r = await createReservation({ giftId: gift.id, ...await guest() });
    await markReservationReceived(r.reservationId);
    await expect(cancelReservationById(r.reservationId)).rejects.toMatchObject({ code: "NOT_ACTIVE" });
    expect(await available(gift.id)).toBe(0);
  });
});

describe("gestão de presentes", () => {
  it("não permite reduzir o total abaixo do já reservado e recalcula o disponível", async () => {
    const gift = await makeGift(3);
    await createReservation({ giftId: gift.id, ...await guest(1) });
    await createReservation({ giftId: gift.id, ...await guest(2) });
    const input = { name: gift.name, description: "", category: "COZINHA" as const, price: null, status: "PUBLISHED" as const, sortOrder: 0 };
    await expect(updateGift(gift.id, { ...input, quantityTotal: 1 }, undefined)).rejects.toMatchObject({ code: "QUANTITY_BELOW_RESERVED" });
    await updateGift(gift.id, { ...input, quantityTotal: 5 }, undefined);
    expect(await available(gift.id)).toBe(3);
  });

  it("só exclui presentes sem histórico de reservas", async () => {
    const used = await makeGift(1);
    const r = await createReservation({ giftId: used.id, ...await guest() });
    await cancelReservationById(r.reservationId);
    await expect(deleteGift(used.id)).rejects.toMatchObject({ code: "HAS_RESERVATIONS" });

    const fresh = await makeGift(1);
    await deleteGift(fresh.id);
    expect(await db.gift.findUnique({ where: { id: fresh.id } })).toBeNull();
  });

  it("o catálogo público mostra só publicados e nenhum dado de convidado", async () => {
    const pub = await makeGift(1, { name: "Visível" });
    await makeGift(1, { status: "HIDDEN", name: "Oculto" });
    await createReservation({ giftId: pub.id, ...await guest() });
    const list = await listPublicGifts();
    expect(list.map((g) => g.name)).toEqual(["Visível"]);
    expect(JSON.stringify(list)).not.toContain("convidado1@example.com");
    expect(Object.keys(list[0])).not.toContain("reservations");
  });
});
