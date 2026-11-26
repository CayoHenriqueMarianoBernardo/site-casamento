import { Monogram, OliveSprig } from "@/components/botanical/ornaments";

export function SiteFooter({ a, b, dateLabel, message }: { a: string; b: string; dateLabel: string | null; message: string }) {
  return (
    <footer className="bg-forest-deep py-16 text-center text-ivory">
      <div className="mx-auto max-w-3xl px-5">
        <Monogram a={a} b={b} className="text-ivory" />
        <p className="mt-5 font-serif text-4xl font-light">
          {a} <span className="italic text-gold">&amp;</span> {b}
        </p>
        {dateLabel && <p className="eyebrow mt-3 text-sage">{dateLabel}</p>}
        <div className="mt-6 flex justify-center">
          <OliveSprig className="h-6 w-28 text-olive" />
        </div>
        <p className="mt-6 font-serif text-lg italic text-ivory/70">{message}</p>
        <nav className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[0.68rem] uppercase tracking-[0.22em] text-ivory/70" aria-label="Rodapé">
          <a href="#historia" className="hover:text-gold">Nossa História</a>
          <a href="#grande-dia" className="hover:text-gold">O Grande Dia</a>
          <a href="#presentes" className="hover:text-gold">Presentes</a>
          <a href="#rsvp" className="hover:text-gold">RSVP</a>
        </nav>
      </div>
    </footer>
  );
}
