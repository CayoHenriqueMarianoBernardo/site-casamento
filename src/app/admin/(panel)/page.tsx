import { requireAdmin } from "@/server/auth/session";
import { CalendarHeart, Gift, PackageCheck, Users } from "lucide-react";
import Link from "next/link";
import { Panel, PageHeader, RESERVATION_STATUS } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { daysUntil, formatDateTime } from "@/lib/utils";
import { getDashboardStats } from "@/server/services/dashboard";
import { getSiteContent } from "@/server/services/content";
import { CATEGORY_LABELS } from "@/server/validation/schemas";

export const metadata = { title: "Visão geral" };

function Donut({ segments }: { segments: { value: number; color: string; label: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <svg viewBox="0 0 140 140" className="size-40 shrink-0 -rotate-90" role="img" aria-label="Distribuição das reservas por status">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--color-sage-mist)" strokeWidth="16" />
        {total > 0 &&
          segments.map((s) => {
            const len = (s.value / total) * c;
            const el = (
              <circle key={s.label} cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
            );
            offset += len;
            return el;
          })}
        <text x="70" y="70" transform="rotate(90 70 70)" textAnchor="middle" dominantBaseline="central" className="fill-forest font-serif text-[30px]">
          {total}
        </text>
      </svg>
      <ul className="w-full space-y-2.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2 text-ink-soft">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} /> {s.label}
            </span>
            <span className="font-medium text-forest">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function DashboardPage() {
  await requireAdmin();
  const [s, content] = await Promise.all([getDashboardStats(), getSiteContent()]);
  const pct = s.totalUnits ? Math.round((s.reservedUnits / s.totalUnits) * 100) : 0;
  const daysLeft = daysUntil(content.weddingDate);

  const cards = [
    { label: "Presentes publicados", value: s.gifts.PUBLISHED, hint: `${s.gifts.HIDDEN} oculto(s) · ${s.gifts.ARCHIVED} arquivado(s)`, icon: Gift },
    { label: "Unidades reservadas", value: `${s.reservedUnits}/${s.totalUnits}`, hint: `${pct}% da lista · ${s.availableUnits} livre(s)`, icon: PackageCheck },
    { label: "Pessoas confirmadas", value: s.rsvp.people, hint: `${s.rsvp.confirmed} resposta(s) sim · ${s.rsvp.declined} não`, icon: Users },
    {
      label: "Contagem regressiva",
      value: daysLeft === null ? "—" : daysLeft > 0 ? `${daysLeft} dias` : "Hoje!",
      hint: daysLeft === null ? "Defina a data em Conteúdo" : "até o grande dia",
      icon: CalendarHeart,
    },
  ];

  return (
    <>
      <PageHeader eyebrow="Painel" title="Visão geral" description="Acompanhe a lista de presentes e as confirmações em tempo real." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="relative overflow-hidden rounded-lg bg-white/70 p-5 shadow-soft ring-1 ring-olive/10" data-testid="stat-card">
            <Icon className="absolute right-4 top-4 size-5 text-olive/50" aria-hidden />
            <p className="text-[0.66rem] font-medium uppercase tracking-[0.18em] text-olive">{label}</p>
            <p className="mt-3 font-serif text-4xl text-forest">{value}</p>
            <p className="mt-1 text-xs text-ink-soft">{hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-2" title="Reservas por status">
          <Donut
            segments={[
              { label: "Ativas", value: s.reservation.ACTIVE, color: "var(--color-olive)" },
              { label: "Recebidas", value: s.reservation.RECEIVED, color: "var(--color-gold)" },
              { label: "Canceladas", value: s.reservation.CANCELLED, color: "var(--color-sage-soft)" },
            ]}
          />
        </Panel>

        <Panel className="lg:col-span-3" title="Progresso por categoria">
          {s.byCategory.length === 0 ? (
            <p className="text-sm text-ink-soft">Nenhum presente cadastrado.</p>
          ) : (
            <ul className="space-y-4">
              {s.byCategory.map((c) => {
                const p = c.total ? (c.reserved / c.total) * 100 : 0;
                return (
                  <li key={c.category}>
                    <div className="flex justify-between text-sm">
                      <span className="text-ink">{CATEGORY_LABELS[c.category]}</span>
                      <span className="text-ink-soft">
                        {c.reserved} de {c.total}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sage-mist">
                      <div className="h-full rounded-full bg-gradient-to-r from-olive to-sage" style={{ width: `${p}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="mt-6" title="Reservas recentes">
        {s.recent.length === 0 ? (
          <p className="text-sm text-ink-soft">Ainda não há reservas. Assim que um convidado reservar, ela aparecerá aqui.</p>
        ) : (
          <ul className="divide-y divide-olive/10">
            {s.recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium text-forest">{r.gift.name}</p>
                  <p className="text-xs text-ink-soft">
                    {r.guestName} · {formatDateTime(r.createdAt)}
                  </p>
                </div>
                <Badge variant={RESERVATION_STATUS[r.status].variant}>{RESERVATION_STATUS[r.status].label}</Badge>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/reservas" className="mt-4 inline-block text-sm text-olive underline-offset-4 hover:underline">
          Ver todas as reservas
        </Link>
      </Panel>
    </>
  );
}
