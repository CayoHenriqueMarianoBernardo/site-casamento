"use client";

import { ArrowDown, Gift } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { OliveSprig } from "@/components/botanical/ornaments";
import { Button } from "@/components/ui/button";
import { Countdown } from "./countdown";

type Props = {
  partnerOne: string;
  partnerTwo: string;
  message: string;
  dateLabel: string | null;
  weekday: string | null;
  dateIso: string | null;
  image: { src: string; width: number; height: number };
};

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ partnerOne, partnerTwo, message, dateLabel, weekday, dateIso, image }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "8%"]);

  const enter = (delay: number, y = 18) => ({
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1.1, delay, ease },
  });

  return (
    <section
      id="inicio"
      ref={ref}
      className="forest-paper relative isolate overflow-hidden lg:min-h-[100svh]"
      aria-label={`${partnerOne} e ${partnerTwo}`}
    >
      {/* ── Foto principal com degradê ───────────────────────────── */}
      <motion.div
        className="hero-photo-mask relative h-[78svh] min-h-[460px] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[64%]"
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.8, ease }}
      >
        <motion.div className="absolute inset-0" style={{ y: photoY }}>
          <Image
            src={image.src}
            alt={`${partnerOne} e ${partnerTwo}`}
            fill
            preload
            loading="eager"
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover object-[50%_18%]"
          />
        </motion.div>
        {/* degradês: verde profundo funde a foto ao fundo, sem cobrir os rostos */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-forest/50 via-transparent via-25% to-forest/70 lg:hidden" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-forest/70 via-forest/10 via-40% to-transparent lg:block" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-forest/80 via-transparent via-30% to-forest/40 lg:block" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,transparent_40%,rgb(41_62_49/0.35))]" />
        <div className="pointer-events-none absolute inset-0 mix-blend-soft-light bg-gradient-to-br from-gold/25 via-transparent to-sage/30" />
      </motion.div>

      {/* ── Texto ───────────────────────────────────────────────── */}
      <div className="relative z-10 mx-auto -mt-40 max-w-7xl px-5 pb-16 sm:-mt-48 sm:px-8 lg:mt-0 lg:flex lg:min-h-[100svh] lg:items-center lg:pb-0">
        <div className="max-w-xl text-center lg:text-left">
          <motion.p {...enter(0.3)} className="eyebrow text-gold">
            Vamos nos casar
          </motion.p>

          <h1 className="mt-5 font-serif text-[clamp(3.4rem,13vw,7.5rem)] font-light leading-[0.88] text-ivory">
            <motion.span {...enter(0.45, 28)} className="block">
              {partnerOne}
            </motion.span>
            <motion.span
              {...enter(0.65, 10)}
              className="-my-1 block font-serif text-[0.62em] font-light italic leading-none text-gold lg:ml-[0.9em]"
              aria-label="e"
            >
              &amp;
            </motion.span>
            <motion.span {...enter(0.8, 28)} className="block lg:ml-[0.35em]">
              {partnerTwo}
            </motion.span>
          </h1>

          <motion.div {...enter(1)} className="mt-7 flex items-center justify-center gap-4 lg:justify-start">
            <OliveSprig className="h-6 w-20 -scale-x-100 text-sage lg:hidden" />
            <p className="font-serif text-xl italic text-ivory/90 sm:text-2xl">
              {dateLabel ? (
                <>
                  <span className="capitalize">{weekday}</span>, {dateLabel}
                </>
              ) : (
                <span className="text-ivory/70">Data em breve</span>
              )}
            </p>
            <OliveSprig className="h-6 w-20 text-sage" />
          </motion.div>

          <motion.p {...enter(1.15)} className="mx-auto mt-6 max-w-md text-[0.98rem] leading-relaxed text-ivory/80 lg:mx-0">
            {message}
          </motion.p>

          {dateIso && (
            <motion.div {...enter(1.3)} className="mt-8 flex justify-center lg:justify-start">
              <Countdown iso={dateIso} />
            </motion.div>
          )}

          <motion.div {...enter(1.45)} className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button asChild variant="gold" size="lg" className="w-full sm:w-auto">
              <a href="#presentes">
                <Gift /> Lista de Presentes
              </a>
            </Button>
            <Button asChild variant="outline-light" size="lg" className="w-full sm:w-auto">
              <a href="#historia">Nossa História</a>
            </Button>
          </motion.div>
        </div>
      </div>

      <motion.a
        href="#historia"
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-ivory/60 hover:text-ivory lg:flex"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        aria-label="Rolar para Nossa História"
      >
        <span className="eyebrow text-[0.6rem]">Role</span>
        <ArrowDown className="size-4 motion-safe:animate-bounce" />
      </motion.a>
    </section>
  );
}
