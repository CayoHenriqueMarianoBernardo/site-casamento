import { Bath, BedDouble, CookingPot, Flower2, Gift, Microwave, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  COZINHA: CookingPot,
  ELETRODOMESTICOS: Microwave,
  QUARTO: BedDouble,
  BANHEIRO: Bath,
  DECORACAO: Flower2,
  OUTROS: Gift,
};

/** Foto do presente ou, sem foto, uma ilustração botânica da categoria (nada de imagem genérica). */
export function GiftVisual({
  imageId,
  name,
  category,
  className,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw",
}: {
  imageId: string | null;
  name: string;
  category: string;
  className?: string;
  sizes?: string;
}) {
  if (imageId) {
    return (
      <div className={cn("relative overflow-hidden bg-sage-mist", className)}>
        <Image src={`/media/${imageId}`} alt={name} fill sizes={sizes} className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05]" />
      </div>
    );
  }
  const Icon = CATEGORY_ICONS[category] ?? Gift;
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,var(--color-linen),var(--color-sage-mist)_75%)]",
        className,
      )}
      role="img"
      aria-label={name}
    >
      <svg viewBox="0 0 200 200" className="absolute size-[78%] text-olive/35 transition-transform duration-[1.5s] group-hover:rotate-6" fill="none" aria-hidden>
        <circle cx="100" cy="100" r="62" stroke="currentColor" strokeWidth="0.8" />
        <circle cx="100" cy="100" r="56" className="stroke-gold/60" strokeWidth="0.6" strokeDasharray="1 4" />
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          // arredondado: evita divergência de ponto flutuante entre servidor e navegador
          const x = Math.round((100 + Math.cos(a) * 74) * 100) / 100;
          const y = Math.round((100 + Math.sin(a) * 74) * 100) / 100;
          const r = Math.round((a * 180) / Math.PI + 60);
          return (
            <ellipse key={i} cx={x} cy={y} rx="8" ry="2.8" transform={`rotate(${r} ${x} ${y})`} fill="currentColor" fillOpacity={i % 2 ? 0.5 : 0.25} />
          );
        })}
      </svg>
      <Icon className="relative size-14 text-olive transition-transform duration-700 group-hover:scale-110" strokeWidth={1} aria-hidden />
    </div>
  );
}
