"use client";

import { ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import Image from "next/image";
import { useActionState, useState } from "react";
import { saveGiftAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { centsToInput } from "@/lib/utils";
import { CATEGORY_LABELS, GIFT_CATEGORIES } from "@/server/validation/schemas";

type Gift = {
  id: string;
  name: string;
  description: string;
  category: (typeof GIFT_CATEGORIES)[number];
  quantityTotal: number;
  quantityAvailable: number;
  priceCents: number | null;
  status: "PUBLISHED" | "HIDDEN" | "ARCHIVED";
  sortOrder: number;
  imageId: string | null;
};

export function GiftForm({ gift }: { gift?: Gift }) {
  const [state, action, pending] = useActionState(saveGiftAction, null);
  const [preview, setPreview] = useState<string | null>(gift?.imageId ? `/media/${gift.imageId}` : null);
  const [removeImage, setRemoveImage] = useState(false);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const committed = gift ? gift.quantityTotal - gift.quantityAvailable : 0;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_300px]" noValidate>
      {gift && <input type="hidden" name="id" value={gift.id} />}
      <input type="hidden" name="removeImage" value={removeImage ? "1" : "0"} />

      <div className="space-y-5 rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10 sm:p-6">
        <div>
          <Label htmlFor="g-name">Nome do presente</Label>
          <Input id="g-name" name="name" defaultValue={gift?.name} maxLength={120} aria-invalid={!!errors?.name} />
          <FieldError messages={errors?.name} />
        </div>
        <div>
          <Label htmlFor="g-desc">Descrição</Label>
          <Textarea id="g-desc" name="description" defaultValue={gift?.description} maxLength={800} rows={4} />
          <FieldError messages={errors?.description} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="g-cat">Categoria</Label>
            <NativeSelect id="g-cat" name="category" defaultValue={gift?.category ?? ""} aria-invalid={!!errors?.category}>
              <option value="" disabled>
                Selecione
              </option>
              {GIFT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </NativeSelect>
            <FieldError messages={errors?.category} />
          </div>
          <div>
            <Label htmlFor="g-status">Visibilidade</Label>
            <NativeSelect id="g-status" name="status" defaultValue={gift?.status === "HIDDEN" ? "HIDDEN" : "PUBLISHED"} disabled={gift?.status === "ARCHIVED"}>
              <option value="PUBLISHED">Publicado no site</option>
              <option value="HIDDEN">Oculto</option>
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="g-qty">Quantidade total</Label>
            <Input id="g-qty" name="quantityTotal" type="number" inputMode="numeric" min={Math.max(1, committed)} max={999} defaultValue={gift?.quantityTotal ?? 1} aria-invalid={!!errors?.quantityTotal} />
            {gift && <p className="mt-1 text-xs text-ink-soft">{committed} unidade(s) já reservada(s).</p>}
            <FieldError messages={errors?.quantityTotal} />
          </div>
          <div>
            <Label htmlFor="g-price">Valor de referência (R$, opcional)</Label>
            <Input id="g-price" name="price" inputMode="decimal" placeholder="Ex.: 249,90" defaultValue={centsToInput(gift?.priceCents)} aria-invalid={!!errors?.price} />
            <FieldError messages={errors?.price} />
          </div>
          <div>
            <Label htmlFor="g-order">Ordem de exibição</Label>
            <Input id="g-order" name="sortOrder" type="number" defaultValue={gift?.sortOrder ?? 0} />
          </div>
        </div>
        {state && !state.ok && (
          <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
            {state.error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Salvar presente
        </Button>
      </div>

      <div className="rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10">
        <Label>Foto</Label>
        <div className="relative mt-1 aspect-square overflow-hidden rounded-md bg-sage-mist ring-1 ring-olive/15">
          {preview && !removeImage ? (
            <Image src={preview} alt="Pré-visualização" fill sizes="300px" className="object-cover" unoptimized={preview.startsWith("blob:")} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-ink-soft">
              <ImagePlus className="size-8 text-olive/60" />
              Sem foto: o site exibe a ilustração da categoria.
            </div>
          )}
        </div>
        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-full border border-olive/40 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-olive hover:bg-sage-mist">
          <ImagePlus className="size-4" /> Escolher imagem
          <input
            type="file"
            name="image"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setPreview(URL.createObjectURL(f));
                setRemoveImage(false);
              }
            }}
          />
        </label>
        {preview && !removeImage && gift?.imageId && (
          <button type="button" onClick={() => setRemoveImage(true)} className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs text-danger hover:underline">
            <Trash2 className="size-3.5" /> Remover foto
          </button>
        )}
        <p className="mt-3 text-xs text-ink-soft">JPG, PNG, WebP ou AVIF até 4 MB. A imagem é otimizada automaticamente.</p>
      </div>
    </form>
  );
}
