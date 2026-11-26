import type { Metadata } from "next";
import { WeddingSite } from "@/components/site/wedding-site";
import { getInvitation } from "@/server/services/guests";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ convite?: string | string[] }> };

/** Vindo do convite (?convite=token), o convidado pode reservar presentes no site principal. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { convite } = await searchParams;
  return convite ? { robots: { index: false, follow: false } } : {};
}

export default async function HomePage({ searchParams }: Props) {
  const { convite } = await searchParams;
  const token = typeof convite === "string" ? convite : undefined;
  const guest = token ? await getInvitation(token) : null;
  const invitation = guest && token ? { token, name: guest.name, maxCompanions: guest.maxCompanions, response: guest.rsvp } : undefined;
  return <WeddingSite invitation={invitation} />;
}
