import "server-only";
import sharp, { type OutputInfo } from "sharp";
import { db } from "../db";
import { DomainError } from "../errors";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);

/**
 * Valida e normaliza uma imagem enviada pelo painel:
 * - limita tamanho e dimensões (protege contra "bombas" de descompressão);
 * - confere o conteúdo real com o sharp (não confia na extensão nem no MIME);
 * - aplica a orientação EXIF, redimensiona sem cortar e reencoda em WebP,
 *   descartando metadados (GPS, câmera etc.).
 */
export async function storeUploadedImage(file: File, maxSide = 2000) {
  if (!(file instanceof File) || file.size === 0) throw new DomainError("NO_FILE", "Selecione uma imagem.");
  if (file.size > MAX_UPLOAD_BYTES) throw new DomainError("TOO_LARGE", "A imagem deve ter no máximo 4 MB.");
  if (file.type && !ACCEPTED.has(file.type)) {
    throw new DomainError("BAD_TYPE", "Formato não suportado. Use JPG, PNG, WebP ou AVIF.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  let output: { data: Buffer; info: OutputInfo };
  try {
    const image = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });
    const meta = await image.metadata();
    if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) throw new Error("format");
    output = await image
      .rotate()
      .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new DomainError("BAD_IMAGE", "Não foi possível ler esta imagem. Envie outro arquivo.");
  }

  return db.media.create({
    data: {
      data: new Uint8Array(output.data),
      mimeType: "image/webp",
      width: output.info.width,
      height: output.info.height,
      size: output.info.size,
    },
    select: { id: true, width: true, height: true },
  });
}

export function getMedia(id: string) {
  return db.media.findUnique({ where: { id }, select: { data: true, mimeType: true } });
}

/** Remove mídias que não são mais referenciadas por nada. */
export async function pruneOrphanMedia() {
  const content = await db.siteContent.findUnique({ where: { id: 1 }, select: { heroImageId: true, storyImageId: true } });
  const keep = [content?.heroImageId, content?.storyImageId].filter((v): v is string => !!v);
  await db.media.deleteMany({
    // Grace period prevents pruning an upload between creation and attachment by another request.
    where: { createdAt: { lt: new Date(Date.now() - 864e5) }, gifts: { none: {} }, gallery: { none: {} }, id: { notIn: keep } },
  });
}
