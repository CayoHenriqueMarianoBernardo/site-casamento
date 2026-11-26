import "server-only";
import { db } from "../db";
import { rsvpInputSchema } from "../validation/schemas";
import { lockInvitation } from "./guests";
import { DomainError } from "../errors";

export async function createRsvp(raw: unknown) {
  const input = rsvpInputSchema.parse(raw);
  const { website: _honeypot, invitationToken, ...data } = input;
  void _honeypot;
  return db.$transaction(async (tx) => {
    const guest = await lockInvitation(tx, invitationToken);
    const content = await tx.siteContent.findUnique({ where: { id: 1 }, select: { rsvpDeadline: true } });
    if (content?.rsvpDeadline) {
      const end = new Date(content.rsvpDeadline);
      end.setUTCHours(23 + 3, 59, 59, 999);
      if (Date.now() > end.getTime()) throw new DomainError("DEADLINE", "O prazo de confirmação terminou. Fale com os noivos.");
    }
    if (data.companions > guest.maxCompanions) throw new DomainError("COMPANIONS", `Seu convite permite até ${guest.maxCompanions} acompanhante(s).`);
    if (data.companions > 0 && !data.companionNames) throw new DomainError("COMPANIONS", "Informe os nomes dos acompanhantes.");
    const record = { ...data, name: guest.name, guestId: guest.id };
    return tx.rsvp.upsert({ where: { guestId: guest.id }, create: record, update: record, select: { id: true, attending: true } });
  });
}

export function listRsvps(q?: string) {
  const term = q?.trim();
  return db.rsvp.findMany({
    where: term
      ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { contact: { contains: term, mode: "insensitive" } }] }
      : undefined,
    orderBy: { createdAt: "desc" },
  });
}

export async function deleteRsvp(id: string) {
  await db.rsvp.delete({ where: { id } });
}

function csvCell(value: unknown) {
  let s = value === null || value === undefined ? "" : String(value);
  // neutraliza injeção de fórmulas em planilhas
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function rsvpsToCsv() {
  const rows = await listRsvps();
  const header = ["Nome", "Contato", "Presença", "Acompanhantes", "Nomes dos acompanhantes", "Mensagem", "Enviado em"];
  const lines = rows.map((r) =>
    [
      r.name,
      r.contact,
      r.attending ? "Confirmado" : "Não poderá ir",
      r.companions,
      r.companionNames,
      r.message,
      r.createdAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }),
    ]
      .map(csvCell)
      .join(";"),
  );
  // BOM para o Excel abrir acentos corretamente
  return "﻿" + [header.map(csvCell).join(";"), ...lines].join("\r\n");
}
