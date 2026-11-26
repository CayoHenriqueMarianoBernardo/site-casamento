"use client";

import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  addGalleryImageAction,
  deleteTimelineAction,
  saveContentAction,
  saveContentImageAction,
  saveTimelineAction,
  updateGalleryImageAction,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Notice } from "./ui";

type Errors = Record<string, string[] | undefined> | undefined;

function Field({
  name,
  label,
  defaultValue,
  errors,
  textarea,
  rows,
  hint,
  className,
  ...rest
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  errors: Errors;
  textarea?: boolean;
  rows?: number;
  hint?: string;
  className?: string;
} & Omit<React.ComponentProps<"input">, "name" | "defaultValue">) {
  const id = `c-${name}`;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      {textarea ? (
        <Textarea id={id} name={name} defaultValue={defaultValue ?? ""} rows={rows ?? 4} aria-invalid={!!errors?.[name]} />
      ) : (
        <Input id={id} name={name} defaultValue={defaultValue ?? ""} aria-invalid={!!errors?.[name]} {...rest} />
      )}
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      <FieldError messages={errors?.[name]} />
    </div>
  );
}

export type ContentFormValues = Record<
  | "partnerOneName"
  | "partnerTwoName"
  | "weddingDate"
  | "heroMessage"
  | "storyTitle"
  | "storyText"
  | "ceremonyTime"
  | "ceremonyVenue"
  | "ceremonyAddress"
  | "ceremonyMapsUrl"
  | "receptionTime"
  | "receptionVenue"
  | "receptionAddress"
  | "receptionMapsUrl"
  | "dressCode"
  | "extraInfo"
  | "giftsIntro"
  | "rsvpIntro"
  | "rsvpDeadline"
  | "footerMessage"
  | "whatsappMessage",
  string
>;

function Group({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-2xl text-forest">{title}</h2>
      {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function ContentForm({ values }: { values: ContentFormValues }) {
  const [state, action, pending] = useActionState(saveContentAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-6" noValidate>
      <Group title="Casal e data" description="A contagem regressiva aparece no site apenas quando a data estiver preenchida.">
        <Field name="partnerOneName" label="Primeiro nome" defaultValue={values.partnerOneName} errors={errors} maxLength={60} />
        <Field name="partnerTwoName" label="Segundo nome" defaultValue={values.partnerTwoName} errors={errors} maxLength={60} />
        <Field name="weddingDate" label="Data do casamento" type="date" defaultValue={values.weddingDate} errors={errors} hint="Deixe vazio enquanto não estiver definida." />
        <Field name="ceremonyTime" label="Horário da cerimônia" type="time" defaultValue={values.ceremonyTime} errors={errors} />
        <Field name="heroMessage" label="Mensagem romântica (abertura)" textarea rows={3} defaultValue={values.heroMessage} errors={errors} className="sm:col-span-2" />
      </Group>

      <Group title="Nossa História">
        <Field name="storyTitle" label="Título" defaultValue={values.storyTitle} errors={errors} className="sm:col-span-2" />
        <Field name="storyText" label="Texto" textarea rows={8} defaultValue={values.storyText} errors={errors} className="sm:col-span-2" hint="Separe parágrafos com uma linha em branco." />
      </Group>

      <Group title="Cerimônia" description="Sem link do Maps, o botão é gerado a partir do local e do endereço.">
        <Field name="ceremonyVenue" label="Local" defaultValue={values.ceremonyVenue} errors={errors} placeholder="[Nome do local]" />
        <Field name="ceremonyAddress" label="Endereço" defaultValue={values.ceremonyAddress} errors={errors} placeholder="[Rua, número, bairro, cidade]" />
        <Field name="ceremonyMapsUrl" label="Link do Google Maps (opcional)" defaultValue={values.ceremonyMapsUrl} errors={errors} className="sm:col-span-2" placeholder="https://maps.google.com/..." />
      </Group>

      <Group title="Recepção">
        <Field name="receptionVenue" label="Local" defaultValue={values.receptionVenue} errors={errors} placeholder="[Nome do local]" />
        <Field name="receptionTime" label="Horário" type="time" defaultValue={values.receptionTime} errors={errors} />
        <Field name="receptionAddress" label="Endereço" defaultValue={values.receptionAddress} errors={errors} placeholder="[Rua, número, bairro, cidade]" />
        <Field name="receptionMapsUrl" label="Link do Google Maps (opcional)" defaultValue={values.receptionMapsUrl} errors={errors} placeholder="https://maps.google.com/..." />
      </Group>

      <Group title="Informações e textos">
        <Field name="dressCode" label="Traje" defaultValue={values.dressCode} errors={errors} placeholder="Ex.: Esporte fino" />
        <Field name="rsvpDeadline" label="Prazo para confirmar presença" type="date" defaultValue={values.rsvpDeadline} errors={errors} />
        <Field name="extraInfo" label="Informações adicionais" textarea rows={3} defaultValue={values.extraInfo} errors={errors} className="sm:col-span-2" />
        <Field name="giftsIntro" label="Introdução da lista de presentes" textarea rows={3} defaultValue={values.giftsIntro} errors={errors} className="sm:col-span-2" />
        <Field name="rsvpIntro" label="Introdução do RSVP" textarea rows={2} defaultValue={values.rsvpIntro} errors={errors} className="sm:col-span-2" />
        <Field name="footerMessage" label="Mensagem do rodapé" defaultValue={values.footerMessage} errors={errors} className="sm:col-span-2" />
        <Field name="whatsappMessage" label="Mensagem do WhatsApp" textarea rows={4} defaultValue={values.whatsappMessage} errors={errors} className="sm:col-span-2" hint="Use {convidado}, {casal} e {link}. O marcador {link} é obrigatório." />
      </Group>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-full bg-forest/95 p-2 pl-5 shadow-lift backdrop-blur">
        <p className="flex-1 text-sm text-ivory/80">
          {state?.ok ? "✓ Conteúdo salvo e publicado." : state && !state.ok ? <span className="text-gold-soft">{state.error}</span> : "Alterações aparecem no site assim que salvas."}
        </p>
        <Button type="submit" variant="gold" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Salvar conteúdo
        </Button>
      </div>
    </form>
  );
}

export function ImageSlot({ field, label, src, isDefault, hint }: { field: "heroImageId" | "storyImageId"; label: string; src: string; isDefault: boolean; hint: string }) {
  const [state, action, pending] = useActionState(saveContentImageAction, null);
  // a prévia pertence ao estado em que foi escolhida; após um envio bem-sucedido ela some sozinha
  const [picked, setPicked] = useState<{ url: string; at: typeof state } | null>(null);
  const preview = picked && (picked.at === state || !state?.ok) ? picked.url : null;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10">
      <p className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-olive">{label}</p>
      <div className="relative mt-3 h-72 overflow-hidden rounded-md bg-sage-mist">
        <Image src={preview ?? src} alt={label} fill sizes="320px" className="object-contain" unoptimized={!!preview} />
      </div>
      <p className="mt-2 text-xs text-ink-soft">{hint}</p>
      <form ref={formRef} action={action} className="mt-3 flex flex-wrap gap-2">
        <input type="hidden" name="field" value={field} />
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-olive/40 px-4 py-2 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-olive hover:bg-sage-mist">
          <ImagePlus className="size-4" /> Escolher
          <input
            type="file"
            name="image"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPicked(f ? { url: URL.createObjectURL(f), at: state } : null);
            }}
          />
        </label>
        {preview && (
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Upload />} Enviar
          </Button>
        )}
      </form>
      {!isDefault && !preview && (
        <form action={action} className="mt-2">
          <input type="hidden" name="field" value={field} />
          <input type="hidden" name="reset" value="1" />
          <button type="submit" className="flex cursor-pointer items-center gap-1.5 text-xs text-olive hover:underline">
            <RotateCcw className="size-3.5" /> Remover foto
          </button>
        </form>
      )}
      {state && !state.ok && <p className="mt-2 text-xs text-danger">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-xs text-olive">Foto atualizada no site.</p>}
    </div>
  );
}

type TimelineItem = { id: string; dateLabel: string; title: string; description: string; sortOrder: number };

function TimelineRow({ item }: { item?: TimelineItem }) {
  const [state, action, pending] = useActionState(saveTimelineAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !item) formRef.current?.reset();
  }, [state, item]);

  return (
    <form ref={formRef} action={action} className={cn("grid gap-3 rounded-md p-4 sm:grid-cols-[150px_1fr_80px]", item ? "bg-linen ring-1 ring-olive/10" : "border border-dashed border-olive/40")}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div>
        <Label htmlFor={`t-date-${item?.id ?? "new"}`}>Data / época</Label>
        <Input id={`t-date-${item?.id ?? "new"}`} name="dateLabel" defaultValue={item?.dateLabel} placeholder="Ex.: Março de 2019" aria-invalid={!!errors?.dateLabel} />
      </div>
      <div>
        <Label htmlFor={`t-title-${item?.id ?? "new"}`}>Título</Label>
        <Input id={`t-title-${item?.id ?? "new"}`} name="title" defaultValue={item?.title} aria-invalid={!!errors?.title} />
      </div>
      <div>
        <Label htmlFor={`t-order-${item?.id ?? "new"}`}>Ordem</Label>
        <Input id={`t-order-${item?.id ?? "new"}`} name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 99} />
      </div>
      <div className="sm:col-span-3">
        <Label htmlFor={`t-desc-${item?.id ?? "new"}`}>Descrição</Label>
        <Textarea id={`t-desc-${item?.id ?? "new"}`} name="description" defaultValue={item?.description} rows={2} />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <Button type="submit" size="sm" variant={item ? "outline" : "default"} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : item ? <Save /> : <Plus />} {item ? "Salvar" : "Adicionar marco"}
        </Button>
        {item && (
          <Button type="submit" size="sm" variant="ghost" className="text-danger hover:bg-danger/10" formAction={deleteTimelineAction} formNoValidate>
            <Trash2 /> Remover
          </Button>
        )}
        {state?.ok && <span className="text-xs text-olive">Salvo.</span>}
        {state && !state.ok && <span className="text-xs text-danger">{state.error}</span>}
      </div>
    </form>
  );
}

export function TimelineEditor({ items }: { items: TimelineItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((t) => (
        <TimelineRow key={t.id} item={t} />
      ))}
      <TimelineRow key={`new-${items.length}`} />
    </div>
  );
}

type GalleryRow = { id: string; src: string; alt: string; caption: string | null };

export function GalleryEditor({ items }: { items: GalleryRow[] }) {
  const [state, action, pending] = useActionState(addGalleryImageAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="space-y-5">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((g, i) => (
          <li key={g.id} className="overflow-hidden rounded-md bg-linen ring-1 ring-olive/10">
            <div className="relative aspect-[4/3] bg-sage-mist">
              <Image src={g.src} alt={g.alt} fill sizes="300px" className="object-cover object-[50%_20%]" />
            </div>
            <form action={updateGalleryImageAction} className="space-y-2 p-3">
              <input type="hidden" name="id" value={g.id} />
              <Input name="alt" defaultValue={g.alt} aria-label="Descrição da foto" className="h-9 text-sm" required />
              <Input name="caption" defaultValue={g.caption ?? ""} aria-label="Legenda" placeholder="Legenda (opcional)" className="h-9 text-sm" />
              <div className="flex items-center gap-1">
                <Button type="submit" size="sm" variant="outline">
                  <Save /> Salvar
                </Button>
                <Button type="submit" name="op" value="up" size="icon" variant="ghost" disabled={i === 0} aria-label="Mover para cima" className="size-9">
                  <ArrowUp />
                </Button>
                <Button type="submit" name="op" value="down" size="icon" variant="ghost" disabled={i === items.length - 1} aria-label="Mover para baixo" className="size-9">
                  <ArrowDown />
                </Button>
                <Button type="submit" name="op" value="delete" size="icon" variant="ghost" className="ml-auto size-9 text-danger hover:bg-danger/10" aria-label="Remover foto" formNoValidate>
                  <Trash2 />
                </Button>
              </div>
            </form>
          </li>
        ))}
      </ul>

      <form ref={formRef} action={action} className="grid gap-3 rounded-md border border-dashed border-olive/40 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <Label htmlFor="g-file">Nova foto</Label>
          <Input id="g-file" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="pt-2 text-sm" />
        </div>
        <div>
          <Label htmlFor="g-alt">Descrição (acessibilidade)</Label>
          <Input id="g-alt" name="alt" placeholder="Ex.: O casal na praia ao pôr do sol" />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Plus />} Adicionar
        </Button>
        <input type="hidden" name="caption" value="" />
        {state && !state.ok && (
          <div className="sm:col-span-3">
            <Notice tone="error">{state.error}</Notice>
          </div>
        )}
      </form>
    </div>
  );
}
