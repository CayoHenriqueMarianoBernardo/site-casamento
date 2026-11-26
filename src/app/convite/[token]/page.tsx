import { notFound } from "next/navigation";
import { InvitationEnvelope } from "@/components/site/invitation-envelope";
import { InvitationView } from "@/components/site/invitation-view";
import { getInvitation } from "@/server/services/guests";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seu convite", robots: { index: false, follow: false } };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const guest = await getInvitation(token);
  if (!guest) notFound();
  return <InvitationEnvelope name={guest.name}><InvitationView invitation={{ token, name: guest.name, maxCompanions: guest.maxCompanions, response: guest.rsvp }} /></InvitationEnvelope>;
}
