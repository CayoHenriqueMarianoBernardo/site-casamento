"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DomainError, type ActionResult } from "@/server/errors";
import { rateLimit } from "@/server/security/rate-limit";
import { clientFingerprint } from "@/server/security/request";
import { cancelReservationByToken, createReservation } from "@/server/services/reservations";
import { createRsvp } from "@/server/services/rsvp";
import { reservationInputSchema, rsvpInputSchema } from "@/server/validation/schemas";

const TOO_MANY = "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
const GENERIC = "Não foi possível concluir agora. Tente novamente em instantes.";

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

function formToObject(form: FormData) {
  return Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
}

export async function reserveGiftAction(
  _prev: unknown,
  form: FormData,
): Promise<ActionResult<{ token: string; giftName: string }>> {
  const raw = formToObject(form);
  const parsed = reservationInputSchema.safeParse(raw);
  if (!parsed.success) {
    if (raw.website) return { ok: false, error: GENERIC }; // honeypot preenchido → bot
    return { ok: false, error: "Confira os campos destacados.", fieldErrors: fieldErrors(parsed.error) };
  }
  const fp = await clientFingerprint();
  if (!(await rateLimit(`reserve:${fp}`, 8, 600))) return { ok: false, error: TOO_MANY };

  try {
    const result = await createReservation(raw);
    revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
    return { ok: true, data: { token: result.token, giftName: result.giftName } };
  } catch (e) {
    if (e instanceof DomainError) {
      revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
      return { ok: false, error: e.message };
    }
    console.error("reserveGiftAction", e);
    return { ok: false, error: GENERIC };
  }
}

export async function rsvpAction(_prev: unknown, form: FormData): Promise<ActionResult<{ attending: boolean }>> {
  const raw = formToObject(form);
  const parsed = rsvpInputSchema.safeParse(raw);
  if (!parsed.success) {
    if (raw.website) return { ok: false, error: GENERIC };
    return { ok: false, error: "Confira os campos destacados.", fieldErrors: fieldErrors(parsed.error) };
  }
  const fp = await clientFingerprint();
  if (!(await rateLimit(`rsvp:${fp}`, 6, 600))) return { ok: false, error: TOO_MANY };
  try {
    const r = await createRsvp(raw);
    revalidatePath("/admin", "layout");
    return { ok: true, data: { attending: r.attending } };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error("rsvpAction failed");
    return { ok: false, error: GENERIC };
  }
}

export async function cancelReservationAction(_prev: unknown, form: FormData): Promise<ActionResult> {
  const token = String(form.get("token") ?? "");
  const fp = await clientFingerprint();
  if (!(await rateLimit(`cancel:${fp}`, 10, 600))) return { ok: false, error: TOO_MANY };
  try {
    await cancelReservationByToken(token);
    revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
    revalidatePath(`/reserva/${token}`);
    return { ok: true };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error("cancelReservationAction", e);
    return { ok: false, error: GENERIC };
  }
}
