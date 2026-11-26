"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#historia", label: "Nossa História" },
  { href: "#grande-dia", label: "O Grande Dia" },
  { href: "#galeria", label: "Galeria" },
  { href: "#presentes", label: "Presentes" },
  { href: "#rsvp", label: "Confirmar presença" },
];

export function SiteHeader({ initials }: { initials: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-500",
        scrolled ? "bg-ivory/90 py-3 shadow-[0_1px_0_rgb(83_111_83/0.15)] backdrop-blur-md" : "bg-transparent py-5",
      )}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8" aria-label="Principal">
        <a
          href="#inicio"
          className={cn("font-serif text-2xl tracking-wide transition-colors", scrolled ? "text-forest" : "text-ivory")}
        >
          {initials}
        </a>
        <ul className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className={cn(
                  "group relative text-[0.72rem] font-medium uppercase tracking-[0.22em] transition-colors",
                  scrolled ? "text-olive hover:text-forest" : "text-ivory/85 hover:text-ivory",
                )}
              >
                {l.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-gold transition-all duration-300 group-hover:w-full" />
              </a>
            </li>
          ))}
        </ul>
        <DialogPrimitive.Trigger asChild><button
          type="button"
          onClick={() => setOpen(true)}
          className={cn("-mr-2 cursor-pointer rounded-full p-2 lg:hidden", scrolled ? "text-forest" : "text-ivory")}
          aria-label="Abrir menu"
          aria-expanded={open}
        >
          <Menu className="size-6" />
        </button></DialogPrimitive.Trigger>
      </nav>

      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount><DialogPrimitive.Content asChild aria-describedby={undefined}><motion.div
            className="forest-paper fixed inset-0 z-50 flex flex-col lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
            <div className="flex items-center justify-between px-5 py-5">
              <span className="font-serif text-2xl text-ivory">{initials}</span>
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer rounded-full p-2 text-ivory" aria-label="Fechar menu">
                <X className="size-6" />
              </button>
            </div>
            <ul className="flex flex-1 flex-col items-center justify-center gap-7">
              {LINKS.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i + 0.1 }}
                >
                  <a href={l.href} onClick={() => setOpen(false)} className="font-serif text-4xl text-ivory hover:text-gold">
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div></DialogPrimitive.Content></DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </header>
    </DialogPrimitive.Root>
  );
}
