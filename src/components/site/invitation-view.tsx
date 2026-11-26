import { Gift, Heart } from "lucide-react";
import Link from "next/link";
import { CornerFoliage, Monogram, OliveSprig } from "@/components/botanical/ornaments";
import { BigDaySection } from "@/components/site/big-day-section";
import { RsvpSection } from "@/components/site/rsvp-section";
import { Button } from "@/components/ui/button";
import { formatLongDate, formatWeekday } from "@/lib/utils";
import { getSiteContent } from "@/server/services/content";

type Invitation = {
  token: string;
  name: string;
  maxCompanions: number;
  response?: { attending: boolean; contact: string; companions: number; companionNames: string | null; message: string | null } | null;
};

/** Página própria do convite: saudação, detalhes do dia, confirmação de presença e acesso aos presentes. */
export async function InvitationView({ invitation }: { invitation: Invitation }) {
  const content = await getSiteContent();
  const date = content.weddingDate;
  const dateLabel = date ? formatLongDate(date) : null;
  const weekday = date ? formatWeekday(date) : null;
  const siteHref = `/?convite=${encodeURIComponent(invitation.token)}`;

  return (
    <>
      <header className="paper relative overflow-hidden px-5 pb-20 pt-16 text-center sm:pt-24">
        <CornerFoliage className="pointer-events-none absolute -left-10 -top-8 w-48 text-olive/40 sm:w-72" />
        <CornerFoliage className="pointer-events-none absolute -bottom-8 -right-10 w-48 rotate-180 text-olive/40 sm:w-72" />
        <div className="relative mx-auto max-w-2xl">
          <Monogram a={content.partnerOneName} b={content.partnerTwoName} className="text-forest" />
          <p className="eyebrow mt-8 text-olive">Seu convite</p>
          <h1 className="mt-4 break-words text-5xl leading-[1.05] text-forest sm:text-6xl">Olá, {invitation.name}!</h1>
          <OliveSprig className="mx-auto mt-6 h-6 w-28 text-olive" />
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">
            <span className="font-serif text-2xl text-forest">
              {content.partnerOneName} <span className="font-script text-gold">&amp;</span> {content.partnerTwoName}
            </span>
            <br />
            convidam você para celebrar o nosso casamento.
          </p>
          {dateLabel && (
            <p className="mt-5 font-serif text-2xl italic text-olive">
              {weekday && <span className="capitalize">{weekday}, </span>}
              {dateLabel}
            </p>
          )}
          {invitation.maxCompanions > 0 && (
            <p className="mt-4 text-sm text-ink-soft">
              Este convite é válido para você e até {invitation.maxCompanions} acompanhante{invitation.maxCompanions > 1 ? "s" : ""}.
            </p>
          )}
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <a href="#rsvp"><Heart /> Confirmar presença</a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={`${siteHref}#presentes`}><Gift /> Ver presentes disponíveis</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <BigDaySection
          dateLabel={dateLabel}
          weekday={weekday}
          ceremony={{ label: "Cerimônia", time: content.ceremonyTime, venue: content.ceremonyVenue, address: content.ceremonyAddress, mapsUrl: content.ceremonyMapsUrl }}
          reception={{ label: "Recepção", time: content.receptionTime, venue: content.receptionVenue, address: content.receptionAddress, mapsUrl: content.receptionMapsUrl }}
          dressCode={content.dressCode}
          extraInfo={content.extraInfo}
        />
        <RsvpSection invitation={invitation} intro={content.rsvpIntro} deadline={content.rsvpDeadline ? formatLongDate(content.rsvpDeadline) : null} />

        <section className="paper px-5 py-20 text-center sm:py-24">
          <div className="mx-auto max-w-xl">
            <p className="eyebrow text-olive">Lista de presentes</p>
            <h2 className="mt-4 text-4xl text-forest sm:text-5xl">Quer nos presentear?</h2>
            <p className="mt-5 text-ink-soft">{content.giftsIntro}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={`${siteHref}#presentes`}><Gift /> Ver presentes disponíveis</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={siteHref}>Conhecer nosso site</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-forest-deep py-10 text-center text-ivory/70">
        <p className="font-serif text-2xl text-ivory">
          {content.partnerOneName} <span className="italic text-gold">&amp;</span> {content.partnerTwoName}
        </p>
        <p className="mt-2 text-sm">{content.footerMessage}</p>
      </footer>
    </>
  );
}
