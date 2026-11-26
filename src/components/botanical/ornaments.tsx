import { cn } from "@/lib/utils";

type Props = { className?: string };

/** Ramo de oliveira em traço fino — o "detalhe verde oliva" recorrente da identidade. */
export function OliveSprig({ className }: Props) {
  return (
    <svg viewBox="0 0 160 60" fill="none" aria-hidden className={cn("text-olive", className)}>
      <path d="M4 44 C 40 40, 80 30, 156 14" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      {[
        [26, 41, -28],
        [44, 37, 22],
        [62, 33, -30],
        [80, 29, 18],
        [98, 25, -32],
        [116, 21, 16],
        [134, 18, -30],
      ].map(([x, y, r], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y + (i % 2 ? 6 : -6)}
          rx="9"
          ry="3.2"
          transform={`rotate(${r} ${x} ${y + (i % 2 ? 6 : -6)})`}
          fill="currentColor"
          fillOpacity={i % 3 === 0 ? 0.55 : 0.32}
          stroke="currentColor"
          strokeWidth="0.6"
        />
      ))}
      <circle cx="150" cy="15.5" r="2.4" className="fill-gold" />
      <circle cx="141" cy="22" r="1.6" className="fill-gold" fillOpacity="0.7" />
    </svg>
  );
}

/** Divisor central: linha – folha – ponto dourado – folha – linha. */
export function LeafDivider({ className, tone = "olive" }: Props & { tone?: "olive" | "light" }) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)} aria-hidden>
      <span className={cn("h-px w-12 sm:w-20", tone === "olive" ? "bg-olive/40" : "bg-sage/50")} />
      <svg viewBox="0 0 64 16" className={cn("h-4 w-16", tone === "olive" ? "text-olive" : "text-sage")} fill="none">
        <path d="M2 8 H 24" stroke="currentColor" strokeWidth="0.8" />
        <path d="M40 8 H 62" stroke="currentColor" strokeWidth="0.8" />
        <path d="M24 8 C 26 3, 30 2, 31 2 C 30 5, 28 8, 24 8 Z" fill="currentColor" fillOpacity="0.5" stroke="currentColor" strokeWidth="0.5" />
        <path d="M24 8 C 26 13, 30 14, 31 14 C 30 11, 28 8, 24 8 Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="0.5" />
        <path d="M40 8 C 38 3, 34 2, 33 2 C 34 5, 36 8, 40 8 Z" fill="currentColor" fillOpacity="0.5" stroke="currentColor" strokeWidth="0.5" />
        <path d="M40 8 C 38 13, 34 14, 33 14 C 34 11, 36 8, 40 8 Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="0.5" />
        <circle cx="32" cy="8" r="2" className="fill-gold" />
      </svg>
      <span className={cn("h-px w-12 sm:w-20", tone === "olive" ? "bg-olive/40" : "bg-sage/50")} />
    </div>
  );
}

/** Folhagem de canto (eucalipto + ramo), usada em cantos de seções e cartões. */
export function CornerFoliage({ className }: Props) {
  return (
    <svg viewBox="0 0 220 220" fill="none" aria-hidden className={cn("text-olive", className)}>
      <path d="M8 212 C 40 150, 90 90, 210 10" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M60 140 C 40 120, 30 100, 32 80" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M110 84 C 120 60, 140 46, 160 42" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
      {[
        [30, 178, 14],
        [52, 150, 12],
        [76, 122, 13],
        [100, 96, 11],
        [126, 72, 12],
        [152, 50, 10],
        [178, 30, 9],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x - 12} cy={y - 8} r={r} fill="currentColor" fillOpacity={0.14 + (i % 3) * 0.06} stroke="currentColor" strokeWidth="0.6" />
          <circle cx={x + 10} cy={y + 10} r={r * 0.8} className="text-sage" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="0.5" />
        </g>
      ))}
      {[
        [34, 84, -40],
        [36, 100, 30],
        [140, 48, -10],
        [156, 40, 40],
      ].map(([x, y, rot], i) => (
        <ellipse key={`l${i}`} cx={x} cy={y} rx="10" ry="3.6" transform={`rotate(${rot} ${x} ${y})`} fill="currentColor" fillOpacity="0.4" />
      ))}
      <circle cx="196" cy="22" r="2.5" className="fill-gold" />
      <circle cx="64" cy="132" r="1.8" className="fill-gold" fillOpacity="0.8" />
    </svg>
  );
}

/** Monograma com as iniciais do casal em moldura de folhas. */
export function Monogram({ a, b, className }: { a: string; b: string } & Props) {
  return (
    <div className={cn("relative inline-flex size-16 items-center justify-center", className)} aria-hidden>
      <svg viewBox="0 0 64 64" className="absolute inset-0 text-olive" fill="none">
        <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
        <circle cx="32" cy="32" r="26.5" className="stroke-gold" strokeWidth="0.6" strokeDasharray="1 3" />
        <path d="M10 46 C 14 52, 20 56, 26 58" stroke="currentColor" strokeWidth="0.8" />
        <ellipse cx="14" cy="50" rx="3.4" ry="1.4" transform="rotate(50 14 50)" fill="currentColor" fillOpacity="0.5" />
        <ellipse cx="20" cy="55" rx="3.4" ry="1.4" transform="rotate(25 20 55)" fill="currentColor" fillOpacity="0.5" />
        <path d="M54 46 C 50 52, 44 56, 38 58" stroke="currentColor" strokeWidth="0.8" />
        <ellipse cx="50" cy="50" rx="3.4" ry="1.4" transform="rotate(-50 50 50)" fill="currentColor" fillOpacity="0.5" />
        <ellipse cx="44" cy="55" rx="3.4" ry="1.4" transform="rotate(-25 44 55)" fill="currentColor" fillOpacity="0.5" />
      </svg>
      <span className="font-serif text-xl tracking-wide">
        {a.charAt(0)}
        <span className="mx-0.5 font-script text-base text-gold">&</span>
        {b.charAt(0)}
      </span>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <header className={cn("mx-auto max-w-2xl text-center", className)}>
      <p className={cn("eyebrow", tone === "light" ? "text-olive" : "text-gold")}>{eyebrow}</p>
      <h2 className={cn("mt-4 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl", tone === "light" ? "text-forest" : "text-ivory")}>
        {title}
      </h2>
      <LeafDivider className="mt-6" tone={tone === "light" ? "olive" : "light"} />
      {description && (
        <div className={cn("mt-6 text-base leading-relaxed sm:text-lg", tone === "light" ? "text-ink-soft" : "text-ivory/80")}>
          {description}
        </div>
      )}
    </header>
  );
}
