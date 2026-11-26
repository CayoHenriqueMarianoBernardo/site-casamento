import "server-only";
import { db } from "../db";
import type { ContentInput } from "../validation/schemas";
import { DEFAULT_CONTENT } from "@/lib/defaults";

export { DEFAULT_CONTENT, DEFAULT_HERO_IMAGE, DEFAULT_STORY_IMAGE } from "@/lib/defaults";

export async function getSiteContent() {
  const row = await db.siteContent.findUnique({ where: { id: 1 } });
  return row ?? { id: 1, heroImageId: null, storyImageId: null, updatedAt: new Date(0), ...DEFAULT_CONTENT };
}

export type SiteContent = Awaited<ReturnType<typeof getSiteContent>>;

export async function updateSiteContent(input: ContentInput) {
  await db.siteContent.upsert({ where: { id: 1 }, create: { id: 1, ...input }, update: input });
}

export async function setContentImage(field: "heroImageId" | "storyImageId", mediaId: string | null) {
  await db.siteContent.upsert({
    where: { id: 1 },
    create: { id: 1, ...DEFAULT_CONTENT, [field]: mediaId },
    update: { [field]: mediaId },
  });
}

export function listTimeline() {
  return db.timelineEvent.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}

export function listGallery() {
  return db.galleryImage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, mediaId: true, staticSrc: true, alt: true, caption: true, width: true, height: true, sortOrder: true },
  });
}

export type GalleryItem = Awaited<ReturnType<typeof listGallery>>[number];
