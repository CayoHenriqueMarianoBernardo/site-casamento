"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Copy, MessageCircle, Save, Link as LinkIcon, Ban, Trash2 } from "lucide-react";
import { guestAction } from "@/app/actions/guests";
import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/input";

type GuestValues = { id: string; name: string; contact: string; maxCompanions: number; link: string | null; status: string; rsvp: { attending: boolean; companions: number; companionNames: string | null; message: string | null } | null };
const subscribe = () => () => {};

export function GuestEditor({ guest, couple, messageTemplate, baseUrl }: { guest?: GuestValues; couple: string; messageTemplate: string; baseUrl?: string }) {
  const [state, action, pending] = useActionState(guestAction, null);
  const [feedback, setFeedback] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && !guest) formRef.current?.reset(); }, [state, guest]);
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const link = guest?.link ? `${baseUrl || origin}${guest.link}` : "";
  const digits = guest?.contact.replace(/\D/g, "") ?? "";
  const phone = !guest?.contact.includes("@") && digits.length >= 10 ? (digits.length <= 11 ? `55${digits}` : digits) : "";
  const message = messageTemplate.replaceAll("{convidado}", guest?.name || "").replaceAll("{casal}", couple).replaceAll("{link}", link);
  const prefix = guest?.id ?? "new";
  return (
    <form ref={formRef} action={action} onSubmit={() => setFeedback("")} className="space-y-4 rounded-md border border-olive/20 bg-linen p-5" data-testid="guest-editor">
      <input type="hidden" name="id" value={guest?.id ?? ""} />
      <h2 className="text-2xl text-forest">{guest ? guest.name : "Cadastrar convidado"}</h2>
      {guest && <p className="text-sm text-ink-soft">{guest.status}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <div><Label htmlFor={`${prefix}-name`}>Nome do convidado</Label><Input id={`${prefix}-name`} name="name" defaultValue={guest?.name} required maxLength={80} /></div>
        <div><Label htmlFor={`${prefix}-contact`}>Contato do convidado</Label><Input id={`${prefix}-contact`} name="contact" defaultValue={guest?.contact} required maxLength={120} /><p className="mt-1 text-xs text-ink-soft">WhatsApp com DDD e código do país, ou e-mail.</p></div>
        <div><Label htmlFor={`${prefix}-max`}>Limite de acompanhantes</Label><Input id={`${prefix}-max`} name="maxCompanions" type="number" min={0} max={10} defaultValue={guest?.maxCompanions ?? 0} /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="op" value="save" disabled={pending}><Save />{guest ? "Salvar convidado" : "Cadastrar convidado"}</Button>
        {guest && <>
          <Button type="submit" name="op" value="issue" variant="outline" disabled={pending} formNoValidate onClick={(e) => { if (link && !confirm("Gerar um novo convite? O link anterior deixará de funcionar.")) e.preventDefault(); }}><LinkIcon />{link ? "Gerar novo convite" : "Gerar convite"}</Button>
          {link && <Button type="submit" name="op" value="revoke" variant="outline" disabled={pending} formNoValidate onClick={(e) => { if (!confirm("Revogar o acesso deste convite?")) e.preventDefault(); }}><Ban />Revogar convite</Button>}
          <Button type="submit" name="op" value="delete" variant="ghost" className="text-danger" disabled={pending} formNoValidate onClick={(e) => { if (!confirm("Excluir este convidado e sua resposta? O histórico de presentes será mantido.")) e.preventDefault(); }}><Trash2 />Excluir convidado</Button>
        </>}
      </div>
      {link && <div className="space-y-3 border-t border-olive/20 pt-4">
        <Label htmlFor={`${prefix}-link`}>Link individual</Label>
        <Input id={`${prefix}-link`} readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(link); setFeedback("Link copiado."); } catch { setFeedback("Selecione o link acima e copie manualmente."); } }}><Copy />Copiar convite</Button>
          {phone ? <Button asChild variant="outline"><a href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Abrir WhatsApp</a></Button> : <p className="text-sm text-ink-soft">Cadastre um telefone com DDD para abrir o WhatsApp.</p>}
          <Button asChild variant="ghost"><a href={link} target="_blank" rel="noopener noreferrer">Visualizar convite</a></Button>
        </div>
      </div>}
      {guest && <details className="border-t border-olive/20 pt-4">
        <summary className="cursor-pointer py-2 text-sm font-medium text-olive">Gerenciar confirmação de presença</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor={`${prefix}-attending`}>Presença</Label><NativeSelect id={`${prefix}-attending`} name="attending" defaultValue={guest.rsvp ? (guest.rsvp.attending ? "sim" : "nao") : "sim"}><option value="sim">Confirmada</option><option value="nao">Não poderá ir</option></NativeSelect></div>
          <div><Label htmlFor={`${prefix}-companions`}>Acompanhantes confirmados</Label><Input id={`${prefix}-companions`} name="companions" type="number" min={0} max={guest.maxCompanions} defaultValue={guest.rsvp?.companions ?? 0} /></div>
          <div><Label htmlFor={`${prefix}-names`}>Nomes dos acompanhantes</Label><Input id={`${prefix}-names`} name="companionNames" defaultValue={guest.rsvp?.companionNames ?? ""} maxLength={400} /></div>
          <div><Label htmlFor={`${prefix}-message`}>Mensagem</Label><Textarea id={`${prefix}-message`} name="message" defaultValue={guest.rsvp?.message ?? ""} maxLength={500} /></div>
        </div>
        <Button className="mt-4" type="submit" name="op" value="rsvp" variant="outline" disabled={pending} formNoValidate>Salvar confirmação</Button>
      </details>}
      <p role="status" className="text-sm text-olive">{feedback || (state?.ok ? "Alteração salva." : "")}</p>
      {state && !state.ok && <p role="alert" className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
