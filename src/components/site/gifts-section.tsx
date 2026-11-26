"use client";

import { Check, Copy, Heart, Loader2, LockKeyhole } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useMemo, useState } from "react";
import { reserveGiftAction } from "@/app/actions/public";
import { SectionHeading } from "@/components/botanical/ornaments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { cn, formatBRL } from "@/lib/utils";
import { CATEGORY_LABELS, GIFT_CATEGORIES } from "@/server/validation/schemas";
import { GiftVisual } from "./gift-visual";
import { Reveal } from "./reveal";

export type GiftCardData = {
  id: string;
  name: string;
  description: string;
  category: (typeof GIFT_CATEGORIES)[number];
  quantityTotal: number;
  quantityAvailable: number;
  priceCents: number | null;
  imageId: string | null;
  isDemo: boolean;
};

type Invitation = { token: string; name: string };

export function GiftsSection({ gifts, intro, invitation }: { gifts: GiftCardData[]; intro: string; invitation?: Invitation }) {
  const [filter, setFilter] = useState<string>("TODOS");
  const [selected, setSelected] = useState<GiftCardData | null>(null);

  const categories = useMemo(() => GIFT_CATEGORIES.filter((c) => gifts.some((g) => g.category === c)), [gifts]);
  const visible = useMemo(
    () =>
      gifts
        .filter((g) => filter === "TODOS" || g.category === filter)
        // disponíveis primeiro, esgotados ao final
        .sort((a, b) => Number(b.quantityAvailable > 0) - Number(a.quantityAvailable > 0)),
    [gifts, filter],
  );

  return (
    <section id="presentes" className="relative bg-sage-mist/60 py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-olive/40 to-transparent" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading eyebrow="Lista de Presentes" title="Para o nosso novo lar" description={<p>{intro}</p>} />
        </Reveal>

        {gifts.some((g) => g.isDemo) && (
          <p className="mx-auto mt-6 max-w-md text-center text-xs uppercase tracking-[0.2em] text-olive">
            Catálogo de demonstração — itens fictícios para teste
          </p>
        )}

        {categories.length > 1 && (
          <div className="-mx-5 mt-12 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por categoria">
            <div className="flex w-max gap-2 sm:mx-auto sm:flex-wrap sm:justify-center">
              {["TODOS", ...categories].map((c) => {
                const active = filter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(c)}
                    className={cn(
                      "h-10 cursor-pointer rounded-full border px-5 text-[0.7rem] font-medium uppercase tracking-[0.18em] transition-all",
                      active ? "border-olive bg-olive text-ivory shadow-soft" : "border-olive/30 bg-ivory/60 text-olive hover:border-olive",
                    )}
                  >
                    {c === "TODOS" ? "Todos" : CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {gifts.length === 0 ? (
          <p className="mt-16 text-center font-serif text-2xl italic text-olive">A lista será publicada em breve.</p>
        ) : (
          <motion.ul layout className="mt-10 grid grid-cols-1 gap-x-6 gap-y-4 sm:mt-12 sm:gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {visible.map((g) => (
                <motion.li
                  key={g.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <GiftCard gift={g} onReserve={() => setSelected(g)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>

      <ReserveDialog gift={selected} invitation={invitation} onClose={() => setSelected(null)} />
    </section>
  );
}

function GiftCard({ gift, onReserve }: { gift: GiftCardData; onReserve: () => void }) {
  const soldOut = gift.quantityAvailable <= 0;
  return (
    <article
      className={cn(
        "group flex h-full overflow-hidden rounded-sm bg-linen shadow-soft ring-1 ring-olive/10 transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:flex-col",
        soldOut && "ring-olive/20",
      )}
      data-testid="gift-card"
    >
      {/* mobile: imagem lateral compacta · sm+: imagem no topo, estilo catálogo */}
      <div className="relative w-[34%] shrink-0 sm:w-auto">
        <GiftVisual
          imageId={gift.imageId}
          name={gift.name}
          category={gift.category}
          className="h-full min-h-40 sm:aspect-[4/3.4] sm:h-auto [&>svg]:max-sm:size-[95%] [&>.lucide]:max-sm:size-9"
        />
        <div className="absolute left-3 top-3 hidden flex-wrap gap-1.5 sm:flex">
          <Badge className="bg-ivory/90 backdrop-blur">{CATEGORY_LABELS[gift.category]}</Badge>
          {gift.isDemo && <Badge variant="gold">Item de teste</Badge>}
        </div>
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-forest/45 backdrop-blur-[1px]">
            <span className="rounded-full bg-ivory px-3 py-1 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-forest sm:px-4 sm:py-1.5 sm:text-[0.68rem]">
              Reservado
            </span>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
        <div className="mb-2 flex flex-wrap gap-1.5 sm:hidden">
          <Badge>{CATEGORY_LABELS[gift.category]}</Badge>
          {gift.isDemo && <Badge variant="gold">Teste</Badge>}
        </div>
        <h3 className="text-[1.3rem] leading-tight text-forest sm:text-[1.6rem]">{gift.name}</h3>
        {gift.description && <p className="mt-1.5 line-clamp-2 text-[0.82rem] leading-relaxed text-ink-soft sm:mt-2 sm:line-clamp-3 sm:text-sm">{gift.description}</p>}

        <div className="mt-auto pt-3 sm:pt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs text-ink-soft" data-testid="gift-availability">
              <span className={cn("size-1.5 rounded-full", soldOut ? "bg-ink-soft/40" : "bg-olive")} aria-hidden />
              {soldOut ? (
                "Esgotado"
              ) : (
                <span>
                  <span className="font-medium text-olive">{gift.quantityAvailable}</span> de {gift.quantityTotal}{" "}
                  {gift.quantityTotal === 1 ? "disponível" : "disponíveis"}
                </span>
              )}
            </p>
            {gift.priceCents !== null && <span className="font-serif text-xl text-olive sm:hidden">{formatBRL(gift.priceCents)}</span>}
          </div>
          <div className="mt-3 hidden items-baseline justify-between gap-3 border-t border-olive/15 pt-3 sm:flex">
            {gift.priceCents !== null ? (
              <>
                <span className="text-[0.62rem] uppercase tracking-[0.16em] text-ink-soft">Valor de referência</span>
                <span className="font-serif text-2xl text-olive">{formatBRL(gift.priceCents)}</span>
              </>
            ) : (
              <span className="font-serif text-lg italic text-olive">Escolha com carinho</span>
            )}
          </div>
          <Button className="mt-3 h-10 w-full sm:mt-4 sm:h-11" aria-label={soldOut ? undefined : `Reservar presente: ${gift.name}`} onClick={onReserve} disabled={soldOut} variant={soldOut ? "outline" : "default"}>
            {soldOut ? (
              "Já reservado"
            ) : (
              <>
                <Heart /> Reservar
                <span className="hidden sm:inline">presente</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

function ReserveDialog({ gift, onClose, invitation }: { gift: GiftCardData | null; onClose: () => void; invitation?: Invitation }) {
  const [session, setSession] = useState(0);
  // mantém o último presente enquanto o diálogo anima a saída
  const [shown, setShown] = useState<GiftCardData | null>(gift);
  if (gift && gift !== shown) setShown(gift);

  return (
    <Dialog
      open={!!gift}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setSession((k) => k + 1);
        }
      }}
    >
      <DialogContent className="max-w-xl">
        {shown && <ReserveBody key={`${shown.id}-${session}`} gift={shown} invitation={invitation} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ReserveBody({ gift, onDone, invitation }: { gift: GiftCardData; onDone: () => void; invitation?: Invitation }) {
  const [state, action, pending] = useActionState(reserveGiftAction, null);
  const [copied, setCopied] = useState(false);
  const success = state?.ok ? state.data : null;
  // o sucesso só existe após a action no navegador, então window está disponível aqui
  const link = success ? `${window.location.origin}/reserva/${success.token}` : "";
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  if (success) {
    return (
      <div className="text-center" data-testid="reservation-success">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-olive text-ivory">
          <Check className="size-7" />
        </div>
        <DialogTitle className="mt-5">Presente reservado!</DialogTitle>
        <DialogDescription className="mt-2 text-base">
          <span className="font-medium text-forest">{success.giftName}</span> agora está separado para você. Obrigado pelo carinho!
        </DialogDescription>
        <div className="mt-7 rounded-md border border-gold/50 bg-linen p-4 text-left">
          <p className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-olive">
            <LockKeyhole className="size-3.5" /> Seu link privado
          </p>
          <p className="mt-1.5 text-sm text-ink-soft">
            Guarde este link: é por ele que você consulta ou cancela a reserva. Ele não será exibido novamente.
          </p>
          <div className="mt-3 flex gap-2">
            <Input
              readOnly
              value={link}
              className="h-10 text-xs"
              aria-label="Link privado da reserva"
              data-testid="reservation-link"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-10 shrink-0"
              onClick={async () => {
                try { await navigator.clipboard.writeText(link); setCopied(true); } catch { document.querySelector<HTMLInputElement>('[data-testid="reservation-link"]')?.select(); }
              }}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copiado" : "Copiar"}
            </Button>
          </div>
        </div>
        <Button className="mt-7" variant="ghost" onClick={onDone}>
          Voltar à lista
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="eyebrow text-olive">Reservar presente</p>
      <DialogTitle className="mt-2 pr-8">{gift.name}</DialogTitle>
      <DialogDescription className="mt-2">
        A reserva separa uma unidade para você. Não há pagamento pelo site — você entrega o presente como preferir.
      </DialogDescription>
      <form action={action} className="mt-6 space-y-4" noValidate>
        <input type="hidden" name="giftId" value={gift.id} />
        <input type="hidden" name="invitationToken" value={invitation?.token ?? ""} />
        {/* honeypot anti-bot: invisível para pessoas */}
        <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
          <label>
            Não preencha <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <div>
          <Label htmlFor="r-name">Seu nome</Label>
          <Input id="r-name" name="guestName" defaultValue={invitation?.name} readOnly={!!invitation} autoComplete="name" required maxLength={80} aria-invalid={!!errors?.guestName} />
          <FieldError messages={errors?.guestName} />
        </div>
        <div>
          <Label htmlFor="r-contact">E-mail ou telefone</Label>
          <Input id="r-contact" name="guestContact" autoComplete="email" required maxLength={120} aria-invalid={!!errors?.guestContact} />
          <p className="mt-1 text-xs text-ink-soft/80">Visível apenas para os noivos.</p>
          <FieldError messages={errors?.guestContact} />
        </div>
        <div>
          <Label htmlFor="r-msg">Mensagem aos noivos (opcional)</Label>
          <Textarea id="r-msg" name="message" maxLength={400} rows={3} />
        </div>
        {state && !state.ok && (
          <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger" role="alert" data-testid="reservation-error">
            {state.error}
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Heart />} Confirmar reserva
        </Button>
      </form>
    </>
  );
}
