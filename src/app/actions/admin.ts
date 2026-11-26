"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { DomainError, type ActionResult } from "@/server/errors";
import { DUMMY_HASH, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession, requireAdmin } from "@/server/auth/session";
import { rateLimit } from "@/server/security/rate-limit";
import { clientFingerprint } from "@/server/security/request";
import { setContentImage, updateSiteContent } from "@/server/services/content";
import { createGift, deleteGift, setGiftStatus, updateGift } from "@/server/services/gifts";
import { pruneOrphanMedia, storeUploadedImage } from "@/server/services/media";
import {
  cancelReservationById,
  markReservationReceived,
  undoReservationReceived,
} from "@/server/services/reservations";
import { deleteRsvp } from "@/server/services/rsvp";
import { contentInputSchema, giftInputSchema, loginSchema, timelineInputSchema } from "@/server/validation/schemas";

type Result = ActionResult;

function formToObject(form: FormData) {
  return Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
}

function fail(e: unknown, scope: string): { ok: false; error: string } {
  if (e instanceof DomainError) return { ok: false, error: e.message };
  console.error(scope, e);
  return { ok: false, error: "Algo deu errado. Tente novamente." };
}

const idSchema = z.string().trim().min(1).max(40);

function uploadedFile(form: FormData, name: string) {
  const f = form.get(name);
  return f instanceof File && f.size > 0 ? f : null;
}

function refreshPublic() {
  revalidatePath("/");
}

/* ───────────────────────────── autenticação ───────────────────────────── */

export async function loginAction(_prev: unknown, form: FormData): Promise<Result> {
  const parsed = loginSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, error: "Informe e-mail e senha." };
  const { email, password } = parsed.data;

  const fp = await clientFingerprint();
  const allowed = (await rateLimit(`login:${fp}`, 8, 900)) && (await rateLimit(`login-email:${email}`, 10, 900));
  if (!allowed) return { ok: false, error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." };

  const user = await db.adminUser.findUnique({ where: { email } });
  // compara mesmo quando o e-mail não existe, para não revelar quais contas existem
  const valid = await verifyPassword(user?.passwordHash ?? DUMMY_HASH, password);
  if (!user || !valid) return { ok: false, error: "E-mail ou senha incorretos." };

  await db.adminSession.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  await createSession(user.id);
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

/* ───────────────────────────── presentes ───────────────────────────── */

export async function saveGiftAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const id = form.get("id");
  const parsed = giftInputSchema.safeParse(formToObject(form));
  if (!parsed.success) {
    return { ok: false, error: "Confira os campos destacados.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  let savedId: string;
  try {
    const file = uploadedFile(form, "image");
    const removeImage = form.get("removeImage") === "1";
    const image = file ? await storeUploadedImage(file, 1400) : null;
    if (typeof id === "string" && id) {
      await updateGift(id, parsed.data, image ? { imageId: image.id } : removeImage ? { imageId: null } : undefined);
      savedId = id;
    } else {
      savedId = (await createGift(parsed.data, image?.id ?? null)).id;
    }
    if (image || removeImage) await pruneOrphanMedia();
  } catch (e) {
    return fail(e, "saveGiftAction");
  }
  refreshPublic();
  revalidatePath("/admin/presentes");
  redirect(`/admin/presentes/${savedId}?salvo=1`);
}

export async function setGiftStatusAction(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  const status = z.enum(["PUBLISHED", "HIDDEN", "ARCHIVED"]).parse(form.get("status"));
  await setGiftStatus(id, status);
  refreshPublic();
  revalidatePath("/admin/presentes");
  revalidatePath(`/admin/presentes/${id}`);
}

export async function deleteGiftAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  try {
    await deleteGift(id);
    await pruneOrphanMedia();
  } catch (e) {
    return fail(e, "deleteGiftAction");
  }
  refreshPublic();
  revalidatePath("/admin/presentes");
  redirect("/admin/presentes?excluido=1");
}

/* ───────────────────────────── reservas ───────────────────────────── */

export async function reservationAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  const op = z.enum(["cancel", "received", "undo-received"]).parse(form.get("op"));
  try {
    if (op === "cancel") await cancelReservationById(id);
    if (op === "received") await markReservationReceived(id);
    if (op === "undo-received") await undoReservationReceived(id);
  } catch (e) {
    return fail(e, "reservationAction");
  }
  refreshPublic();
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* ───────────────────────────── convidados ───────────────────────────── */

export async function deleteRsvpAction(form: FormData) {
  await requireAdmin();
  await deleteRsvp(idSchema.parse(form.get("id")));
  revalidatePath("/admin/convidados");
  revalidatePath("/admin");
}

/* ───────────────────────────── conteúdo ───────────────────────────── */

export async function saveContentAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const parsed = contentInputSchema.safeParse(formToObject(form));
  if (!parsed.success) {
    return { ok: false, error: "Confira os campos destacados.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  try {
    await updateSiteContent(parsed.data);
  } catch (e) {
    return fail(e, "saveContentAction");
  }
  refreshPublic();
  revalidatePath("/admin/conteudo");
  return { ok: true };
}

export async function saveContentImageAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const field = z.enum(["heroImageId", "storyImageId"]).parse(form.get("field"));
  try {
    if (form.get("reset") === "1") {
      await setContentImage(field, null);
    } else {
      const file = uploadedFile(form, "image");
      if (!file) return { ok: false, error: "Selecione uma imagem." };
      const media = await storeUploadedImage(file, 2400);
      await setContentImage(field, media.id);
    }
    await pruneOrphanMedia();
  } catch (e) {
    return fail(e, "saveContentImageAction");
  }
  refreshPublic();
  revalidatePath("/admin/conteudo");
  return { ok: true };
}

export async function saveTimelineAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const id = form.get("id");
  const parsed = timelineInputSchema.safeParse(formToObject(form));
  if (!parsed.success) {
    return { ok: false, error: "Confira os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  if (typeof id === "string" && id) await db.timelineEvent.update({ where: { id }, data: parsed.data });
  else await db.timelineEvent.create({ data: parsed.data });
  refreshPublic();
  revalidatePath("/admin/conteudo");
  return { ok: true };
}

export async function deleteTimelineAction(form: FormData) {
  await requireAdmin();
  await db.timelineEvent.delete({ where: { id: idSchema.parse(form.get("id")) } });
  refreshPublic();
  revalidatePath("/admin/conteudo");
}

export async function addGalleryImageAction(_prev: unknown, form: FormData): Promise<Result> {
  await requireAdmin();
  const file = uploadedFile(form, "image");
  if (!file) return { ok: false, error: "Selecione uma imagem." };
  const meta = z
    .object({ alt: z.string().trim().min(1, "Descreva a foto").max(200), caption: z.string().trim().max(200).optional() })
    .safeParse(formToObject(form));
  if (!meta.success) return { ok: false, error: "Descreva a foto (texto alternativo).", fieldErrors: z.flattenError(meta.error).fieldErrors };
  try {
    const media = await storeUploadedImage(file, 2000);
    const last = await db.galleryImage.aggregate({ _max: { sortOrder: true } });
    await db.galleryImage.create({
      data: {
        mediaId: media.id,
        alt: meta.data.alt,
        caption: meta.data.caption || null,
        width: media.width,
        height: media.height,
        sortOrder: (last._max.sortOrder ?? 0) + 1,
      },
    });
  } catch (e) {
    return fail(e, "addGalleryImageAction");
  }
  refreshPublic();
  revalidatePath("/admin/conteudo");
  return { ok: true };
}

export async function updateGalleryImageAction(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  const op = form.get("op");
  if (op === "delete") {
    await db.galleryImage.delete({ where: { id } });
    await pruneOrphanMedia();
  } else if (op === "up" || op === "down") {
    const items = await db.galleryImage.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
    const i = items.findIndex((x) => x.id === id);
    const j = op === "up" ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < items.length) {
      [items[i], items[j]] = [items[j], items[i]];
      await db.$transaction(items.map((x, idx) => db.galleryImage.update({ where: { id: x.id }, data: { sortOrder: idx } })));
    }
  } else {
    const data = z
      .object({ alt: z.string().trim().min(1).max(200), caption: z.string().trim().max(200) })
      .parse({ alt: form.get("alt"), caption: form.get("caption") ?? "" });
    await db.galleryImage.update({ where: { id }, data: { alt: data.alt, caption: data.caption || null } });
  }
  refreshPublic();
  revalidatePath("/admin/conteudo");
}
