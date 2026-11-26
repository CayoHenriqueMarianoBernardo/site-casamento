import { afterAll, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import { db } from "@/server/db";
import { storeUploadedImage, getMedia, pruneOrphanMedia, MAX_UPLOAD_BYTES } from "@/server/services/media";
import { DEFAULT_CONTENT } from "@/lib/defaults";
import { resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());
describe("upload de imagens", () => {
  it("rejeita HTML disfarçado de imagem e excesso de tamanho", async () => {
    await expect(storeUploadedImage(new File(["<script>alert(1)</script>"], "foto.png", { type: "image/png" }))).rejects.toMatchObject({ code: "BAD_IMAGE" });
    await expect(storeUploadedImage(new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], "foto.png", { type: "image/png" }))).rejects.toMatchObject({ code: "TOO_LARGE" });
    expect(await db.media.count()).toBe(0);
  });
  it("normaliza, redimensiona e persiste WebP, protegendo fotos referenciadas", async () => {
    const image = await sharp({ create: { width: 100, height: 160, channels: 3, background: "#8fae86" } }).png().toBuffer();
    const stored = await storeUploadedImage(new File([new Uint8Array(image)], "foto.png", { type: "image/png" }), 80);
    expect(stored).toMatchObject({ width: 50, height: 80 });
    const row = await getMedia(stored.id);
    expect(row?.mimeType).toBe("image/webp");
    expect((await sharp(Buffer.from(row!.data)).metadata()).exif).toBeUndefined();
    await db.siteContent.create({ data: { id: 1, ...DEFAULT_CONTENT, heroImageId: stored.id } });
    await db.media.update({ where: { id: stored.id }, data: { createdAt: new Date(0) } });
    await pruneOrphanMedia();
    expect(await getMedia(stored.id)).not.toBeNull();
  });
});
