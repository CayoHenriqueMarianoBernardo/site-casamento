import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/server/auth/session";
import { isDemo } from "@/server/env";
import { getSiteContent } from "@/server/services/content";

export const metadata: Metadata = { title: { default: "Painel · Nosso Dia", template: "%s · Nosso Dia" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const content = await getSiteContent();
  return (
    <div className="min-h-[100svh] bg-linen lg:grid lg:grid-cols-[264px_1fr]">
      <AdminNav names={`${content.partnerOneName} & ${content.partnerTwoName}`} adminName={admin.name} demo={isDemo()} />
      <div className="min-w-0">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
