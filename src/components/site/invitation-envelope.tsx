"use client";

import { useRef, useState } from "react";
import { MailOpen } from "lucide-react";
import { CornerFoliage, OliveSprig } from "@/components/botanical/ornaments";
import { Button } from "@/components/ui/button";

export function InvitationEnvelope({ name, children }: { name: string; children: React.ReactNode }) {
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const reveal = () => {
    setOpened(true);
    requestAnimationFrame(() => { content.current?.focus(); window.scrollTo({ top: 0 }); });
  };
  return <>
    {!opened && <main className="paper flex min-h-svh items-center justify-center overflow-hidden px-5 py-12">
      <div className="w-full max-w-xl text-center">
        <p className="font-serif text-3xl text-forest">Nosso Dia</p>
        <p className="mt-3 text-sm text-ink-soft">Uma celebração. Um novo começo. Você faz parte.</p>
        <div className={`invitation-envelope relative mt-10 flex min-h-80 items-center justify-center overflow-hidden rounded-sm border border-olive/30 bg-sage-soft px-7 py-16 shadow-lift sm:min-h-96 ${opening ? "envelope-opening" : ""}`} onAnimationEnd={event => { if (event.target === event.currentTarget && opening) reveal(); }}>
          <div className="envelope-flap" aria-hidden="true" />
          <CornerFoliage className="pointer-events-none absolute -bottom-6 -left-5 w-40 text-olive/60" />
          <CornerFoliage className="pointer-events-none absolute -right-5 -top-6 w-40 rotate-180 text-olive/60" />
          <div className="relative z-10 w-full rounded-sm border border-gold/70 bg-forest px-5 py-8 text-gold-soft shadow-soft">
            <OliveSprig className="mx-auto h-6 w-24 text-gold" />
            <p className="mt-4 text-sm">Um convite especial para</p>
            <h1 className="mt-3 break-words font-serif text-4xl sm:text-5xl">{name}</h1>
            <p className="mt-5 text-sm text-ivory">Com todo o nosso carinho</p>
          </div>
        </div>
        <Button className="mt-8" size="lg" disabled={opening} onClick={() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) reveal(); else setOpening(true); }}><MailOpen />{opening ? "Abrindo convite…" : "Abrir convite"}</Button>
        <p className="mt-5 text-xs text-ink-soft">Este convite é pessoal. Guarde seu link com carinho.</p>
      </div>
    </main>}
    <div ref={content} tabIndex={-1} hidden={!opened} className={opened ? "invitation-reveal" : ""} aria-label="Convite aberto">{children}</div>
  </>;
}
