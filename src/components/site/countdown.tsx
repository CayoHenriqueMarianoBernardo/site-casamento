"use client";

import { useEffect, useState } from "react";

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    dias: Math.floor(ms / 864e5),
    horas: Math.floor((ms / 36e5) % 24),
    min: Math.floor((ms / 6e4) % 60),
    seg: Math.floor((ms / 1e3) % 60),
    done: ms === 0,
  };
}

/** Contagem regressiva — só é renderizada quando há data definida. Montada no cliente para evitar divergência de hidratação. */
export function Countdown({ iso }: { iso: string }) {
  const target = new Date(iso).getTime();
  const [t, setT] = useState<ReturnType<typeof diff> | null>(null);

  useEffect(() => {
    const tick = () => setT(diff(target));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [target]);

  if (t?.done) {
    return <p className="font-serif text-2xl italic text-gold-soft">Hoje é o grande dia!</p>;
  }

  const items: [string, number | undefined][] = [
    ["dias", t?.dias],
    ["horas", t?.horas],
    ["min", t?.min],
    ["seg", t?.seg],
  ];

  return (
    <div className="flex items-stretch gap-2 sm:gap-3" role="timer" aria-label="Contagem regressiva para o casamento">
      {items.map(([label, value], i) => (
        <div key={label} className="flex items-stretch gap-2 sm:gap-3">
          <div className="min-w-[3.6rem] rounded-sm border border-sage/30 bg-forest-deep/40 px-2 py-2.5 text-center backdrop-blur-sm sm:min-w-[4.5rem]">
            <span className="block font-serif text-3xl leading-none text-ivory tabular-nums sm:text-4xl">
              {value === undefined ? "–" : String(value).padStart(2, "0")}
            </span>
            <span className="mt-1.5 block text-[0.58rem] uppercase tracking-[0.25em] text-sage">{label}</span>
          </div>
          {i < items.length - 1 && <span className="self-center font-serif text-xl text-gold/70">·</span>}
        </div>
      ))}
    </div>
  );
}
