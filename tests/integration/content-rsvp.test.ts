import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { rateLimit } from "@/server/security/rate-limit";
import { getSiteContent, updateSiteContent } from "@/server/services/content";
import { createRsvp, rsvpsToCsv } from "@/server/services/rsvp";
import { contentInputSchema, giftInputSchema } from "@/server/validation/schemas";
import { DEFAULT_CONTENT } from "@/lib/defaults";
import { guest, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

describe("conteúdo do site", () => {
  it("usa os padrões quando ainda não há conteúdo salvo", async () => {
    const c = await getSiteContent();
    expect(c.partnerOneName).toBe("");
    expect(c.partnerTwoName).toBe("");
    expect(c.weddingDate).toBeNull();
  });

  it("salva edições validadas, incluindo data no fuso de Brasília", async () => {
    const parsed = contentInputSchema.parse({
      ...Object.fromEntries(Object.entries(DEFAULT_CONTENT).map(([k, v]) => [k, v ?? ""])),
      partnerOneName: "Ana", partnerTwoName: "Bruno",
      weddingDate: "2027-05-22",
      ceremonyVenue: "Capela Teste",
      ceremonyMapsUrl: "https://maps.google.com/?q=teste",
      ceremonyTime: "16:30",
    });
    await updateSiteContent(parsed);
    const c = await getSiteContent();
    expect(c.ceremonyVenue).toBe("Capela Teste");
    expect(c.ceremonyTime).toBe("16:30");
    expect(c.weddingDate?.toISOString()).toBe("2027-05-22T15:00:00.000Z");
  });

  it("rejeita links que não são http(s) e horários inválidos", () => {
    const base = Object.fromEntries(Object.entries(DEFAULT_CONTENT).map(([k, v]) => [k, v ?? ""]));
    expect(contentInputSchema.safeParse({ ...base, ceremonyMapsUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(contentInputSchema.safeParse({ ...base, ceremonyTime: "25:00" }).success).toBe(false);
    expect(contentInputSchema.safeParse({ ...base, weddingDate: "2027-02-30" }).success).toBe(false);
    expect(contentInputSchema.safeParse({ ...base, whatsappMessage: "Sem marcador do link" }).success).toBe(false);
  });

  it("interpreta preços sem multiplicar por cem um decimal com ponto", () => {
    const base = { name: "Presente", category: "COZINHA", quantityTotal: 1 };
    for (const price of ["199,90", "199.90"]) expect(giftInputSchema.parse({ ...base, price }).price).toBe(19990);
    expect(giftInputSchema.parse({ ...base, price: "1.299,90" }).price).toBe(129990);
    expect(giftInputSchema.safeParse({ ...base, price: "1e3" }).success).toBe(false);
  });
});

describe("RSVP", () => {
  it("registra confirmação com acompanhantes e zera acompanhantes de quem não vai", async () => {
    await createRsvp({ ...await guest(1), name: "Maria", contact: "maria@example.com", attending: "sim", companions: "2", companionNames: "Joao, Ana" });
    await createRsvp({ ...await guest(2), name: "Pedro", contact: "(11) 98888-7777", attending: "nao", companions: "3" });
    const rows = await db.rsvp.findMany({ orderBy: { name: "asc" } });
    expect(rows.map((r) => [r.name, r.attending, r.companions])).toEqual([
      ["Convidado 1", true, 2],
      ["Convidado 2", false, 0],
    ]);
  });

  it("rejeita entradas inválidas", async () => {
    await expect(createRsvp({ name: "", contact: "x", attending: "talvez" })).rejects.toThrow();
    await expect(createRsvp({ name: "Ana", contact: "ana@example.com", attending: "sim", companions: "50" })).rejects.toThrow();
  });

  it("exporta CSV neutralizando fórmulas de planilha", async () => {
    const invite = await guest();
    await db.guest.update({where: {id: invite.guestId}, data: {name: '=HYPERLINK("x")'}});
    await createRsvp({ ...invite, name: "=HYPERLINK(\"x\")", contact: "a@example.com", attending: "sim" });
    const csv = await rsvpsToCsv();
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});

describe("rate limit", () => {
  it("bloqueia após o limite dentro da janela", async () => {
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await rateLimit("teste:abc", 3, 60));
    expect(results).toEqual([true, true, true, false]);
  });
});
