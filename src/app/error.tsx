"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="paper flex min-h-svh flex-col items-center justify-center px-6 text-center">
    <h1 className="text-4xl text-forest">Não foi possível carregar esta página</h1>
    <p className="mt-4 max-w-md text-ink-soft" role="alert">Tente novamente em instantes. Se o problema continuar, entre em contato com os noivos.</p>
    <Button className="mt-6" onClick={reset}>Tentar novamente</Button>
    <Link className="mt-5 text-sm text-olive underline" href="/">Voltar ao Nosso Dia</Link>
  </main>;
}
