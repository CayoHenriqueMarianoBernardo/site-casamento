import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { LeafDivider, Monogram } from "@/components/botanical/ornaments";
import { getCurrentAdmin } from "@/server/auth/session";
import { getSiteContent } from "@/server/services/content";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const content = await getSiteContent();

  return (
    <main className="grid min-h-[100svh] lg:grid-cols-2">
      <div className="forest-paper relative hidden overflow-hidden lg:block">
        <Image src={content.heroImageId ? `/media/${content.heroImageId}` : "/images/botanical-placeholder.svg"} alt="" fill sizes="50vw" className="hero-photo-mask object-cover object-[50%_20%] opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/30 to-forest/40" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-ivory">
          <p className="eyebrow text-gold">Nosso Dia</p>
          <p className="mt-3 font-serif text-5xl font-light">
            {content.partnerOneName} <span className="italic text-gold">&amp;</span> {content.partnerTwoName}
          </p>
        </div>
      </div>
      <div className="paper flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <div className="text-center text-forest">
            <Monogram a={content.partnerOneName} b={content.partnerTwoName} />
            <h1 className="mt-5 text-4xl">Painel dos noivos</h1>
            <LeafDivider className="mt-4" />
            <p className="mt-4 text-sm text-ink-soft">Acesso restrito. Entre com suas credenciais.</p>
          </div>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
