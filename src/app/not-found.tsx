import Link from "next/link";
import { LeafDivider } from "@/components/botanical/ornaments";

export default function NotFound() {
  return (
    <main className="paper flex min-h-[100svh] flex-col items-center justify-center px-5 text-center">
      <p className="eyebrow text-olive">Página não encontrada</p>
      <h1 className="mt-3 text-5xl text-forest">Este caminho não floresceu</h1>
      <LeafDivider className="mt-6" />
      <p className="mt-6 max-w-sm text-ink-soft">O link pode estar incompleto ou a página não existe mais.</p>
      <Link href="/" className="mt-8 text-sm uppercase tracking-[0.2em] text-olive underline-offset-4 hover:underline">
        Voltar ao início
      </Link>
    </main>
  );
}
