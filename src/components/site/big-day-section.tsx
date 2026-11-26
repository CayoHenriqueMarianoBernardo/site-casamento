import { CalendarHeart, Clock, MapPin, Navigation, Shirt, Sparkles } from "lucide-react";
import { OliveSprig, SectionHeading } from "@/components/botanical/ornaments";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";

type Place = { label: string; time: string | null; venue: string | null; address: string | null; mapsUrl: string | null };

type Props = {
  dateLabel: string | null;
  weekday: string | null;
  ceremony: Place;
  reception: Place;
  dressCode: string | null;
  extraInfo: string | null;
};

function mapsHref(p: Place) {
  if (p.mapsUrl) return p.mapsUrl;
  const q = [p.venue, p.address].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

function PlaceCard({ place, index }: { place: Place; index: number }) {
  const href = mapsHref(place);
  const pending = !place.venue && !place.address;
  return (
    <Reveal delay={0.12 * index} className="h-full">
      <article className="group relative flex h-full flex-col rounded-sm border border-sage/25 bg-forest-deep/35 p-7 backdrop-blur-sm transition-colors hover:border-gold/50 sm:p-9">
        <span className="absolute inset-2 rounded-sm border border-olive/40" aria-hidden />
        <div className="relative flex flex-1 flex-col">
          <p className="eyebrow text-gold">{place.label}</p>
          <h3 className="mt-3 text-3xl text-ivory sm:text-4xl">{place.venue ?? "Local a definir"}</h3>
          <OliveSprig className="mt-4 h-5 w-24 text-sage" />
          <dl className="mt-6 space-y-3 text-ivory/80">
            <div className="flex gap-3">
              <dt className="sr-only">Horário</dt>
              <Clock className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />
              <dd>{place.time ? `${place.time.replace(":", "h")}` : "Horário a definir"}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="sr-only">Endereço</dt>
              <MapPin className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />
              <dd className="leading-relaxed">{place.address ?? "Endereço será divulgado em breve"}</dd>
            </div>
          </dl>
          <div className="mt-auto pt-8">
            {href && !pending ? (
              <Button asChild variant="outline-light" size="sm">
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Navigation /> Abrir no Google Maps
                </a>
              </Button>
            ) : (
              <span className="text-xs uppercase tracking-[0.2em] text-sage/70">Mapa disponível em breve</span>
            )}
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function BigDaySection({ dateLabel, weekday, ceremony, reception, dressCode, extraInfo }: Props) {
  return (
    <section id="grande-dia" className="forest-paper relative overflow-hidden py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            tone="dark"
            eyebrow="O Grande Dia"
            title={
              dateLabel ? (
                <>
                  <span className="capitalize">{weekday}</span>
                  <span className="block font-light italic text-gold-soft">{dateLabel}</span>
                </>
              ) : (
                <>
                  Celebre com a gente
                  <span className="block font-light italic text-gold-soft">data em breve</span>
                </>
              )
            }
          />
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <PlaceCard place={ceremony} index={0} />
          <PlaceCard place={reception} index={1} />
        </div>

        {(dressCode || extraInfo) && (
          <Reveal delay={0.2}>
            <div className="mx-auto mt-14 grid max-w-4xl gap-8 border-t border-sage/20 pt-12 text-center sm:grid-cols-2 sm:text-left">
              {dressCode && (
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                  <Shirt className="size-6 shrink-0 text-gold" aria-hidden />
                  <div>
                    <p className="eyebrow text-sage">Traje</p>
                    <p className="mt-2 font-serif text-2xl text-ivory">{dressCode}</p>
                  </div>
                </div>
              )}
              {extraInfo && (
                <div className={`flex flex-col items-center gap-3 sm:flex-row sm:items-start ${dressCode ? "" : "sm:col-span-2"}`}>
                  <Sparkles className="size-6 shrink-0 text-gold" aria-hidden />
                  <div>
                    <p className="eyebrow text-sage">Informações</p>
                    <p className="mt-2 whitespace-pre-line leading-relaxed text-ivory/80">{extraInfo}</p>
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        )}

        {!dateLabel && (
          <p className="mt-12 flex items-center justify-center gap-2 text-sm text-sage">
            <CalendarHeart className="size-4" aria-hidden /> Os detalhes serão atualizados aqui assim que forem definidos.
          </p>
        )}
      </div>
    </section>
  );
}
