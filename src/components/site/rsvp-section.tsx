"use client";

import { Check, Loader2, Send } from "lucide-react";
import { useActionState, useState } from "react";
import { rsvpAction } from "@/app/actions/public";
import { CornerFoliage, SectionHeading } from "@/components/botanical/ornaments";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

const darkField = "border-sage/30 bg-forest-deep/40 text-ivory placeholder:text-ivory/35 focus:border-gold focus:bg-forest-deep/60 focus:ring-gold/25";
const darkLabel = "text-sage";

/** Quantidade limitada pelo convite e um campo de nome por acompanhante (enviados juntos em companionNames). */
function CompanionFields({ max, initialCount, initialNames }: { max: number; initialCount: number; initialNames: string }) {
  const [count, setCount] = useState(Math.min(initialCount, max));
  const [names, setNames] = useState(() => initialNames.split(",").map((n) => n.trim()).filter(Boolean));
  return (
    <div className="space-y-4 sm:col-span-2">
      <p className="text-sm text-ivory/75">Seu convite permite levar até {max} acompanhante{max > 1 ? "s" : ""}.</p>
      <div>
        <Label htmlFor="v-comp" className={darkLabel}>Quantos acompanhantes?</Label>
        <NativeSelect id="v-comp" name="companions" value={count} onChange={(e) => setCount(Number(e.target.value))} className={darkField}>
          {Array.from({ length: max + 1 }).map((_, i) => (
            <option key={i} value={i} className="bg-forest">
              {i === 0 ? "Vou sozinho(a)" : `${i} acompanhante${i > 1 ? "s" : ""}`}
            </option>
          ))}
        </NativeSelect>
      </div>
      <input type="hidden" name="companionNames" value={names.slice(0, count).map((n) => n.trim()).filter(Boolean).join(", ")} />
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Label htmlFor={`v-comp-${i}`} className={darkLabel}>Nome do {i + 1}º acompanhante</Label>
          <Input
            id={`v-comp-${i}`}
            value={names[i] ?? ""}
            onChange={(e) => setNames((prev) => { const next = [...prev]; next[i] = e.target.value.replace(/,/g, ""); return next; })}
            required
            maxLength={80}
            className={darkField}
          />
        </div>
      ))}
    </div>
  );
}

export function RsvpSection({ intro, deadline, invitation }: { intro: string; deadline: string | null; invitation?: { token: string; name: string; maxCompanions: number; response?: { attending: boolean; contact: string; companions: number; companionNames: string | null; message: string | null } | null } }) {
  const [state, action, pending] = useActionState(rsvpAction, null);
  const [attending, setAttending] = useState<"sim" | "nao" | "">(invitation?.response ? (invitation.response.attending ? "sim" : "nao") : "");
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <section id="rsvp" className="forest-paper relative overflow-hidden py-24 sm:py-32">
      <CornerFoliage className="pointer-events-none absolute -right-12 -top-10 w-56 rotate-180 text-sage opacity-30 sm:w-80" />
      <div className="relative mx-auto max-w-3xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            tone="dark"
            eyebrow="RSVP"
            title="Confirme sua presença"
            description={
              <>
                <p>{intro}</p>
                {deadline && <p className="mt-3 font-serif text-xl italic text-gold-soft">Responda até {deadline}</p>}
              </>
            }
          />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative mt-14 rounded-sm border border-sage/25 bg-forest-deep/30 p-6 backdrop-blur-sm sm:p-10">
            <span className="pointer-events-none absolute inset-2 rounded-sm border border-olive/40" aria-hidden />
            {!invitation ? <p className="relative py-6 text-center text-ivory">Para confirmar presença, acesse o link individual enviado pelos noivos.</p> : state?.ok ? (
              <div className="relative py-8 text-center" data-testid="rsvp-success">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold text-forest">
                  <Check className="size-7" />
                </div>
                <h3 className="mt-5 text-4xl text-ivory">{state.data.attending ? "Presença confirmada!" : "Obrigado por avisar"}</h3>
                <p className="mt-3 text-ivory/75">
                  {state.data.attending ? "Mal podemos esperar para celebrar com você." : "Sentiremos sua falta — obrigado pelo carinho."}
                </p>
                <Button className="mt-5" variant="gold" onClick={() => window.location.reload()}>Alterar resposta</Button>
              </div>
            ) : (
              <form action={action} className="relative grid gap-5 sm:grid-cols-2" noValidate>
                <input type="hidden" name="invitationToken" value={invitation.token} />
                <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
                  <label>
                    Não preencha <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="v-name" className={darkLabel}>Nome completo</Label>
                  <Input id="v-name" name="name" defaultValue={invitation.name} readOnly autoComplete="name" className={darkField} maxLength={80} aria-invalid={!!errors?.name} />
                  <FieldError messages={errors?.name} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="v-contact" className={darkLabel}>E-mail ou telefone</Label>
                  <Input id="v-contact" name="contact" defaultValue={invitation.response?.contact} autoComplete="email" className={darkField} maxLength={120} aria-invalid={!!errors?.contact} />
                  <FieldError messages={errors?.contact} />
                </div>

                <fieldset className="sm:col-span-2">
                  <legend className={cn("mb-2 block text-[0.7rem] font-medium uppercase tracking-[0.18em]", darkLabel)}>Você vai?</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ["sim", "Vou com certeza"],
                      ["nao", "Não poderei ir"],
                    ].map(([v, label]) => (
                      <label
                        key={v}
                        className={cn(
                          "flex h-12 cursor-pointer items-center justify-center rounded-md border text-sm transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-gold",
                          attending === v ? "border-gold bg-gold text-forest" : "border-sage/30 text-ivory/85 hover:border-sage",
                        )}
                      >
                        <input
                          type="radio"
                          name="attending"
                          value={v}
                          className="peer sr-only"
                          checked={attending === v}
                          onChange={() => setAttending(v as "sim" | "nao")}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <FieldError messages={errors?.attending} />
                </fieldset>

                {attending === "sim" && invitation.maxCompanions > 0 && (
                  <CompanionFields max={invitation.maxCompanions} initialCount={invitation.response?.companions ?? 0} initialNames={invitation.response?.companionNames ?? ""} />
                )}

                <div className="sm:col-span-2">
                  <Label htmlFor="v-msg" className={darkLabel}>Recado para os noivos (opcional)</Label>
                  <Textarea id="v-msg" name="message" defaultValue={invitation.response?.message ?? ""} rows={3} className={darkField} maxLength={500} />
                </div>

                {state && !state.ok && (
                  <p className="rounded-md bg-danger/20 px-3 py-2 text-sm text-ivory sm:col-span-2" role="alert">
                    {state.error}
                  </p>
                )}

                <Button type="submit" variant="gold" size="lg" className="sm:col-span-2" disabled={pending}>
                  {pending ? <Loader2 className="animate-spin" /> : <Send />} Enviar confirmação
                </Button>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
