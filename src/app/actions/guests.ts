"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { DomainError, type ActionResult } from "@/server/errors";
import { issueInvitation, revokeInvitation, saveGuest } from "@/server/services/guests";
import { rsvpInputSchema } from "@/server/validation/schemas";

export async function guestAction(_previous: unknown, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  try {
    const id = z.string().max(40).parse(form.get("id") ?? "");
    const op = z.enum(["save", "issue", "revoke", "delete", "rsvp"]).parse(form.get("op") ?? "save");
    if (op === "save") await saveGuest(Object.fromEntries(form), id || undefined);
    else {
      if (!id) throw new DomainError("ID", "Selecione um convidado.");
      if (op === "issue") {
        const content = await db.siteContent.findUnique({ where: { id: 1 } });
        if (!content?.partnerOneName || !content.partnerTwoName) throw new DomainError("CONTENT", "Cadastre os nomes do casal em Conteúdo do site antes de gerar convites.");
        await issueInvitation(id);
      }
      if (op === "revoke") await revokeInvitation(id);
      // Reservation history remains, RSVP is removed with its guest by FK.
      if (op === "delete") await db.guest.delete({ where: { id } });
      if (op === "rsvp") await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT "id" FROM "Guest" WHERE "id" = ${id} FOR UPDATE`;
        const guest = await tx.guest.findUniqueOrThrow({ where: { id } });
        const { website: _website, invitationToken: _token, ...data } = rsvpInputSchema.parse({ ...Object.fromEntries(form), name: guest.name, contact: guest.contact });
        void _website; void _token;
        if (data.companions > guest.maxCompanions) throw new DomainError("COMPANIONS", "A resposta excede o limite do convite.");
        if (data.companions > 0 && !data.companionNames) throw new DomainError("COMPANIONS", "Informe os nomes dos acompanhantes.");
        await tx.rsvp.upsert({ where: { guestId: id }, create: { ...data, guestId: id }, update: data });
      });
    }
    revalidatePath("/admin", "layout");
    revalidatePath("/convite/[token]", "page");
    return { ok: true };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0].message };
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error("guestAction failed");
    return { ok: false, error: "Não foi possível salvar. Atualize a página e tente novamente." };
  }
}
