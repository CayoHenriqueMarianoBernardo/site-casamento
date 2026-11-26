import { env } from "@/server/env";
import { GuestEditor } from "@/components/admin/guest-editor";
import { invitationToken, listGuests } from "@/server/services/guests";
import { getSiteContent } from "@/server/services/content";
import { requireAdmin } from "@/server/auth/session";
import { Download, Search, Trash2 } from "lucide-react";
import { deleteRsvpAction } from "@/app/actions/admin";
import { PageHeader } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import { listRsvps } from "@/server/services/rsvp";

export const metadata = { title: "Convidados" };

export default async function GuestsPage({ searchParams }: PageProps<"/admin/convidados">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const [rsvps, guests, content] = await Promise.all([listRsvps(q), listGuests(q), getSiteContent()]);
  const baseUrl = env().APP_URL ? new URL(env().APP_URL!).origin : undefined;
  const yes = rsvps.filter((r) => r.attending);
  const people = yes.reduce((s, r) => s + 1 + r.companions, 0);

  return (
    <>
      <PageHeader
        eyebrow="RSVP"
        title="Convidados"
        description="Cadastre convidados, envie convites individuais e acompanhe as confirmações."
        actions={
          <Button asChild variant="outline">
            <a href="/api/admin/convidados.csv" download>
              <Download /> Exportar CSV
            </a>
          </Button>
        }
      />

      <div className="mb-8 space-y-4">
        <GuestEditor messageTemplate={content.whatsappMessage} baseUrl={baseUrl} couple={`${content.partnerOneName} & ${content.partnerTwoName}`} />
        {guests.map(g => <GuestEditor key={g.id} messageTemplate={content.whatsappMessage} baseUrl={baseUrl} couple={`${content.partnerOneName} & ${content.partnerTwoName}`} guest={{ id: g.id, name: g.name, contact: g.contact, maxCompanions: g.maxCompanions, rsvp: g.rsvp ? { attending: g.rsvp.attending, companions: g.rsvp.companions, companionNames: g.rsvp.companionNames, message: g.rsvp.message } : null, link: g.inviteNonce && !g.revokedAt ? `/convite/${invitationToken(g.id, g.inviteNonce)}` : null, status: g.revokedAt ? "Convite revogado" : g.rsvp ? (g.rsvp.attending ? `Presença confirmada · ${1 + g.rsvp.companions} pessoa(s)` : "Não poderá ir") : "Aguardando resposta" }} />)}
      </div>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          ["Respostas", rsvps.length],
          ["Confirmados", yes.length],
          ["Total de pessoas", people],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white/70 p-4 text-center shadow-soft ring-1 ring-olive/10">
            <p className="font-serif text-3xl text-forest">{value}</p>
            <p className="text-[0.62rem] uppercase tracking-[0.16em] text-olive">{label}</p>
          </div>
        ))}
      </div>

      <form className="mb-6 flex gap-3" role="search">
        <Input name="q" defaultValue={q} placeholder="Buscar por nome ou contato" aria-label="Buscar convidado" />
        <Button type="submit" variant="outline">
          <Search /> Buscar
        </Button>
      </form>

      {rsvps.length === 0 ? (
        <p className="rounded-lg bg-white/60 p-10 text-center text-ink-soft ring-1 ring-olive/10">Nenhuma confirmação ainda.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white/70 shadow-soft ring-1 ring-olive/10">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-olive/15 text-[0.62rem] uppercase tracking-[0.16em] text-olive">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">Contato</th>
                <th className="px-4 py-3 font-medium">Presença</th>
                <th className="px-4 py-3 font-medium">Acomp.</th>
                <th className="px-4 py-3 font-medium">Enviado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-olive/10">
              {rsvps.map((r) => (
                <tr key={r.id} className="align-top" data-testid="rsvp-row">
                  <td className="px-4 py-3">
                    <p className="font-medium text-forest">{r.name}</p>
                    {r.companionNames && <p className="text-xs text-ink-soft">Com: {r.companionNames}</p>}
                    {r.message && <p className="mt-1 text-xs italic text-ink-soft">“{r.message}”</p>}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{r.contact}</td>
                  <td className="px-4 py-3">
                    <Badge variant={r.attending ? "olive" : "muted"}>{r.attending ? "Vai" : "Não vai"}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink">{r.companions}</td>
                  <td className="px-4 py-3 text-xs text-ink-soft">{formatDateTime(r.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <form action={deleteRsvpAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="cursor-pointer rounded-full p-2 text-ink-soft hover:bg-danger/10 hover:text-danger" aria-label={`Excluir resposta de ${r.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
