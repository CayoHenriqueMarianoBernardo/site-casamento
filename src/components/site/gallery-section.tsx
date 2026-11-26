"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { LeafDivider, OliveSprig, SectionHeading } from "@/components/botanical/ornaments";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export type GalleryPhoto = { id: string; src: string; alt: string; caption: string | null; width: number; height: number };

/** Padrão editorial que se repete: retratos altos e quadros largos alternados. */
const PATTERN = [
  "sm:col-span-4 sm:row-span-2",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-3 sm:row-span-2",
  "sm:col-span-3 sm:row-span-2",
  "sm:col-span-2 sm:row-span-2",
];

export function GallerySection({ photos, names }: { photos: GalleryPhoto[]; names: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const open = index !== null;

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  if (photos.length === 0) return null;
  const few = photos.length < 3;
  const current = index !== null ? photos[index] : null;

  return (
    <section id="galeria" className="paper relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading eyebrow="Galeria" title="Momentos que guardamos" />
        </Reveal>

        <div
          className={cn(
            "mt-16 grid gap-4 sm:gap-5",
            few ? "mx-auto max-w-4xl grid-cols-1 sm:grid-cols-[1fr_auto_1fr] sm:items-center" : "grid-cols-2 sm:auto-rows-[180px] sm:grid-cols-6 lg:auto-rows-[220px]",
          )}
        >
          {few ? (
            <>
              <GalleryTile photo={photos[0]} onOpen={() => setIndex(0)} className="aspect-[4/5]" delay={0} />
              <Reveal className="flex flex-col items-center justify-center gap-5 px-6 py-6 text-center">
                <OliveSprig className="h-6 w-24" />
                <p className="max-w-[14rem] font-serif text-2xl italic leading-snug text-forest">
                  “O amor floresce onde é cuidado.”
                </p>
                <LeafDivider />
                <p className="eyebrow text-olive">{names}</p>
              </Reveal>
              {photos[1] ? (
                <GalleryTile photo={photos[1]} onOpen={() => setIndex(1)} className="aspect-[4/5]" delay={0.1} />
              ) : (
                <div className="hidden sm:block" />
              )}
            </>
          ) : (
            photos.map((p, i) => (
              <GalleryTile
                key={p.id}
                photo={p}
                onOpen={() => setIndex(i)}
                className={cn("aspect-[4/5] sm:aspect-auto", PATTERN[i % PATTERN.length], i % 3 === 0 && "col-span-2")}
                delay={(i % 3) * 0.08}
              />
            ))
          )}
        </div>
      </div>

      <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-forest-deep/95 backdrop-blur-sm" />
          <DialogPrimitive.Content className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-12" aria-describedby={undefined}>
            <DialogPrimitive.Title className="sr-only">{current?.alt ?? "Foto"}</DialogPrimitive.Title>
            <AnimatePresence mode="wait">
              {current && (
                <motion.figure
                  key={current.id}
                  className="relative flex max-h-full max-w-5xl flex-col items-center"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <Image
                    src={current.src}
                    alt={current.alt}
                    width={current.width}
                    height={current.height}
                    sizes="90vw"
                    className="max-h-[82dvh] w-auto rounded-sm object-contain shadow-lift"
                  />
                  {current.caption && <figcaption className="mt-4 font-serif text-xl italic text-ivory/85">{current.caption}</figcaption>}
                </motion.figure>
              )}
            </AnimatePresence>
            <DialogPrimitive.Close className="absolute right-4 top-4 cursor-pointer rounded-full p-2.5 text-ivory/80 hover:bg-ivory/10 hover:text-ivory" aria-label="Fechar">
              <X className="size-6" />
            </DialogPrimitive.Close>
            {photos.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-ivory/20 p-3 text-ivory/80 hover:bg-ivory/10 sm:left-6" aria-label="Foto anterior">
                  <ChevronLeft className="size-5" />
                </button>
                <button type="button" onClick={() => go(1)} className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-ivory/20 p-3 text-ivory/80 hover:bg-ivory/10 sm:right-6" aria-label="Próxima foto">
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </section>
  );
}

function GalleryTile({ photo, onOpen, className, delay }: { photo: GalleryPhoto; onOpen: () => void; className?: string; delay: number }) {
  return (
    <Reveal delay={delay} className={cn("relative", className)}>
      <button
        type="button"
        onClick={onOpen}
        className="group absolute inset-0 block size-full cursor-zoom-in overflow-hidden rounded-sm bg-sage-mist"
        aria-label={`Ampliar foto: ${photo.alt}`}
      >
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover object-[50%_20%] transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
        />
        <span className="pointer-events-none absolute inset-2 rounded-sm border border-ivory/0 transition-colors duration-500 group-hover:border-ivory/60" />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      </button>
    </Reveal>
  );
}
