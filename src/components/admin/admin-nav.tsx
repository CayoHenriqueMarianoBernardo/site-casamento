"use client";

import { Dialog as DialogPrimitive } from "radix-ui";

import { ExternalLink, Gift, LayoutDashboard, LogOut, Menu, NotebookPen, ScrollText, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/actions/admin";
import { OliveSprig } from "@/components/botanical/ornaments";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Visão geral", icon: LayoutDashboard },
  { href: "/admin/presentes", label: "Presentes", icon: Gift },
  { href: "/admin/reservas", label: "Reservas", icon: ScrollText },
  { href: "/admin/convidados", label: "Convidados", icon: Users },
  { href: "/admin/conteudo", label: "Conteúdo do site", icon: NotebookPen },
];

export function AdminNav({ names, adminName, demo }: { names: string; adminName: string; demo: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <>
      <div className="px-6 pb-6 pt-7">
        <p className="eyebrow text-[0.6rem] text-gold">Nosso Dia</p>
        <p className="mt-2 font-serif text-2xl leading-tight text-ivory">{names}</p>
        <OliveSprig className="mt-3 h-5 w-24 text-sage" />
        {demo && <p className="mt-3 inline-block rounded-full bg-gold/90 px-2.5 py-0.5 text-[0.58rem] font-medium uppercase tracking-[0.18em] text-forest">Demonstração</p>}
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Painel">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                active ? "bg-olive text-ivory shadow-soft" : "text-ivory/70 hover:bg-forest-deep/60 hover:text-ivory",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={cn("size-4", active ? "text-gold-soft" : "text-sage")} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-sage/15 px-3 py-4">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-ivory/70 hover:bg-forest-deep/60 hover:text-ivory">
          <ExternalLink className="size-4 text-sage" /> Ver site
        </a>
        <form action={logoutAction}>
          <button type="submit" className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm text-ivory/70 hover:bg-forest-deep/60 hover:text-ivory">
            <LogOut className="size-4 text-sage" /> Sair
          </button>
        </form>
        <p className="px-3 pt-2 text-xs text-ivory/40">Conectado como {adminName}</p>
      </div>
    </>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <header className="forest-paper sticky top-0 z-30 flex items-center justify-between px-4 py-3 lg:hidden">
        <span className="font-serif text-xl text-ivory">{names}</span>
        <DialogPrimitive.Trigger asChild><button type="button" onClick={() => setOpen(true)} className="cursor-pointer rounded-full p-2 text-ivory" aria-label="Abrir menu do painel">
          <Menu className="size-5" />
        </button></DialogPrimitive.Trigger>
      </header>
      <aside className="forest-paper sticky top-0 hidden h-[100svh] flex-col lg:flex">{nav}</aside>
      {open && (
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-forest-deep/60 lg:hidden" />
          <DialogPrimitive.Content className="forest-paper fixed inset-y-0 left-0 z-50 flex w-72 max-w-full flex-col lg:hidden" aria-describedby={undefined}>
            <DialogPrimitive.Title className="sr-only">Menu do painel</DialogPrimitive.Title>
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3 cursor-pointer rounded-full p-2 text-ivory" aria-label="Fechar menu">
              <X className="size-5" />
            </button>
            {nav}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </DialogPrimitive.Root>
  );
}
