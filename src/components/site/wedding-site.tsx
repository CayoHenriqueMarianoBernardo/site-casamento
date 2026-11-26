import { BigDaySection } from "@/components/site/big-day-section";
import { GallerySection } from "@/components/site/gallery-section";
import { GiftsSection } from "@/components/site/gifts-section";
import { Hero } from "@/components/site/hero";
import { RsvpSection } from "@/components/site/rsvp-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { StorySection } from "@/components/site/story-section";
import { formatLongDate, formatWeekday, mediaUrl, toDateInput } from "@/lib/utils";
import { DEFAULT_HERO_IMAGE, DEFAULT_STORY_IMAGE, getSiteContent, listGallery, listTimeline } from "@/server/services/content";
import { listPublicGifts } from "@/server/services/gifts";
import { db } from "@/server/db";



async function mediaSize(id: string | null) {
  if (!id) return null;
  return db.media.findUnique({ where: { id }, select: { width: true, height: true } });
}

export async function WeddingSite({ invitation }: { invitation?: { token: string; name: string; maxCompanions: number; response?: { attending: boolean; contact: string; companions: number; companionNames: string | null; message: string | null } | null } }) {
  const [content, timeline, gallery, gifts] = await Promise.all([getSiteContent(), listTimeline(), listGallery(), listPublicGifts()]);
  const [heroSize, storySize] = await Promise.all([mediaSize(content.heroImageId), mediaSize(content.storyImageId)]);

  const date = content.weddingDate;
  const dateLabel = date ? formatLongDate(date) : null;
  const weekday = date ? formatWeekday(date) : null;
  const names = `${content.partnerOneName} & ${content.partnerTwoName}`;
  if (!content.partnerOneName || !content.partnerTwoName) return <main className="paper flex min-h-svh flex-col items-center justify-center px-6 text-center"><h1 className="text-6xl text-forest">Nosso Dia</h1><p className="mt-5 max-w-md text-ink-soft">Estamos preparando cada detalhe com carinho. Em breve, nosso convite estará aqui.</p></main>;

  const heroImage = content.heroImageId && heroSize ? { src: mediaUrl(content.heroImageId, ""), ...heroSize } : DEFAULT_HERO_IMAGE;
  const storyImage = content.storyImageId && storySize ? { src: mediaUrl(content.storyImageId, ""), ...storySize } : DEFAULT_STORY_IMAGE;

  return (
    <>
      <SiteHeader initials={`${content.partnerOneName.charAt(0)} & ${content.partnerTwoName.charAt(0)}`} />
      <main>
        <Hero
          partnerOne={content.partnerOneName}
          partnerTwo={content.partnerTwoName}
          message={content.heroMessage}
          dateLabel={dateLabel}
          weekday={weekday}
          dateIso={date ? `${toDateInput(date)}T${content.ceremonyTime || "12:00"}:00-03:00` : null}
          image={heroImage}
        />
        <StorySection title={content.storyTitle} text={content.storyText} image={storyImage} imageAlt={`Foto de ${names}`} timeline={timeline} />
        <BigDaySection
          dateLabel={dateLabel}
          weekday={weekday}
          ceremony={{ label: "Cerimônia", time: content.ceremonyTime, venue: content.ceremonyVenue, address: content.ceremonyAddress, mapsUrl: content.ceremonyMapsUrl }}
          reception={{ label: "Recepção", time: content.receptionTime, venue: content.receptionVenue, address: content.receptionAddress, mapsUrl: content.receptionMapsUrl }}
          dressCode={content.dressCode}
          extraInfo={content.extraInfo}
        />
        <GallerySection
          names={names}
          photos={gallery.map((g) => ({
            id: g.id,
            src: g.mediaId ? `/media/${g.mediaId}` : (g.staticSrc ?? ""),
            alt: g.alt,
            caption: g.caption,
            width: g.width,
            height: g.height,
          }))}
        />
        <GiftsSection gifts={gifts} intro={content.giftsIntro} invitation={invitation} />
        <RsvpSection invitation={invitation} intro={content.rsvpIntro} deadline={content.rsvpDeadline ? formatLongDate(content.rsvpDeadline) : null} />
      </main>
      <SiteFooter a={content.partnerOneName} b={content.partnerTwoName} dateLabel={dateLabel} message={content.footerMessage} />
    </>
  );
}
