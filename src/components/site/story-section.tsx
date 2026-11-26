import Image from "next/image";
import { CornerFoliage, OliveSprig, SectionHeading } from "@/components/botanical/ornaments";
import { Reveal } from "./reveal";

type Props = {
  title: string;
  text: string;
  image: { src: string; width: number; height: number };
  imageAlt: string;
  timeline: { id: string; dateLabel: string; title: string; description: string }[];
};

export function StorySection({ title, text, image, imageAlt, timeline }: Props) {
  const paragraphs = text.split(/\n\s*\n/).filter(Boolean);

  return (
    <section id="historia" className="paper relative overflow-hidden py-24 sm:py-32">
      <CornerFoliage className="pointer-events-none absolute -left-10 -top-6 w-48 rotate-90 opacity-50 sm:w-64" />
      <CornerFoliage className="pointer-events-none absolute -bottom-10 -right-8 w-48 -rotate-90 opacity-40 sm:w-72" />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading eyebrow="Nossa História" title={title} />
        </Reveal>

        <div className="mt-16 grid items-center gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
          <Reveal className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none">
            {/* moldura editorial: arco + filete dourado + borda oliva deslocada */}
            <div className="absolute -inset-3 translate-x-4 translate-y-4 rounded-t-[999px] border border-olive/40" aria-hidden />
            <div className="relative overflow-hidden rounded-t-[999px] bg-sage-mist shadow-lift">
              <Image
                src={image.src}
                alt={imageAlt}
                width={image.width}
                height={image.height}
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="aspect-[3/4] h-auto w-full object-cover object-[50%_20%]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest/30 via-transparent to-transparent" />
            </div>
            <OliveSprig className="absolute -bottom-6 -left-6 h-10 w-32 -rotate-12" />
          </Reveal>

          <div className="lg:col-span-7">
            <Reveal delay={0.1}>
              <div className="space-y-5 text-[1.05rem] leading-[1.85] text-ink-soft first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-7xl first-letter:leading-[0.8] first-letter:text-olive">
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Reveal>
          </div>
        </div>

        {timeline.length > 0 && (
          <div className="mt-24 sm:mt-28">
            <Reveal>
              <p className="eyebrow text-center text-olive">Nossos capítulos</p>
            </Reveal>
            <ol className="relative mx-auto mt-12 max-w-4xl before:absolute before:bottom-0 before:left-[11px] before:top-0 before:w-px before:bg-gradient-to-b before:from-transparent before:via-olive/50 before:to-transparent sm:before:left-1/2">
              {timeline.map((t, i) => (
                <Reveal
                  as="li"
                  key={t.id}
                  delay={0.05 * i}
                  className={`relative pb-12 pl-10 last:pb-0 sm:w-1/2 ${i % 2 === 0 ? "sm:pl-0 sm:pr-14 sm:text-right" : "sm:ml-auto sm:pl-14"}`}
                >
                  <span
                    className={`absolute left-0 top-1.5 flex size-[23px] items-center justify-center rounded-full border border-olive bg-ivory ${i % 2 === 0 ? "sm:left-auto sm:-right-[11.5px]" : "sm:-left-[11.5px]"}`}
                    aria-hidden
                  >
                    <span className="size-2 rounded-full bg-gold" />
                  </span>
                  <p className="eyebrow text-gold-deep">{t.dateLabel}</p>
                  <h3 className="mt-2 text-3xl text-forest">{t.title}</h3>
                  {t.description && <p className="mt-2 leading-relaxed text-ink-soft">{t.description}</p>}
                </Reveal>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
