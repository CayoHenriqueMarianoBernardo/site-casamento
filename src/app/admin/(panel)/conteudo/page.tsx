import { requireAdmin } from "@/server/auth/session";
import { ContentForm, GalleryEditor, ImageSlot, TimelineEditor } from "@/components/admin/content-editors";
import { PageHeader, Panel } from "@/components/admin/ui";
import { toDateInput } from "@/lib/utils";
import { DEFAULT_HERO_IMAGE, DEFAULT_STORY_IMAGE, getSiteContent, listGallery, listTimeline } from "@/server/services/content";

export const metadata = { title: "Conteúdo do site" };

export default async function ContentPage() {
  await requireAdmin();
  const [c, timeline, gallery] = await Promise.all([getSiteContent(), listTimeline(), listGallery()]);
  const s = (v: string | null | undefined) => v ?? "";

  return (
    <>
      <PageHeader eyebrow="Site" title="Conteúdo do site" description="Tudo o que você editar aqui é publicado imediatamente, sem mexer em código." />

      <div className="grid gap-4 sm:grid-cols-2">
        <ImageSlot
          field="heroImageId"
          label="Foto principal (abertura)"
          src={c.heroImageId ? `/media/${c.heroImageId}` : DEFAULT_HERO_IMAGE.src}
          isDefault={!c.heroImageId}
          hint="Prefira fotos verticais. A imagem não é cortada nos rostos: o enquadramento prioriza a parte superior."
        />
        <ImageSlot
          field="storyImageId"
          label="Foto da Nossa História"
          src={c.storyImageId ? `/media/${c.storyImageId}` : DEFAULT_STORY_IMAGE.src}
          isDefault={!c.storyImageId}
          hint="Exibida em moldura de arco ao lado do texto."
        />
      </div>

      <div className="mt-6">
        <ContentForm
          values={{
            partnerOneName: c.partnerOneName,
            partnerTwoName: c.partnerTwoName,
            weddingDate: toDateInput(c.weddingDate),
            heroMessage: c.heroMessage,
            storyTitle: c.storyTitle,
            storyText: c.storyText,
            ceremonyTime: s(c.ceremonyTime),
            ceremonyVenue: s(c.ceremonyVenue),
            ceremonyAddress: s(c.ceremonyAddress),
            ceremonyMapsUrl: s(c.ceremonyMapsUrl),
            receptionTime: s(c.receptionTime),
            receptionVenue: s(c.receptionVenue),
            receptionAddress: s(c.receptionAddress),
            receptionMapsUrl: s(c.receptionMapsUrl),
            dressCode: s(c.dressCode),
            extraInfo: s(c.extraInfo),
            giftsIntro: c.giftsIntro,
            rsvpIntro: c.rsvpIntro,
            rsvpDeadline: toDateInput(c.rsvpDeadline),
            footerMessage: c.footerMessage,
            whatsappMessage: c.whatsappMessage,
          }}
        />
      </div>

      <Panel className="mt-6" title="Linha do tempo" description="Os marcos da Nossa História, em ordem crescente.">
        <TimelineEditor items={timeline} />
      </Panel>

      <Panel className="mt-6" title="Galeria" description="Fotos exibidas na galeria editorial do site, com ampliação ao clicar.">
        <GalleryEditor
          items={gallery.map((g) => ({ id: g.id, src: g.mediaId ? `/media/${g.mediaId}` : (g.staticSrc ?? ""), alt: g.alt, caption: g.caption }))}
        />
      </Panel>
    </>
  );
}
