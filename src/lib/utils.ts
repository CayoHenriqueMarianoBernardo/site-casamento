import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const TZ = "America/Sao_Paulo";

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatWeekday(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long" }).format(date);
}

export function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(date);
}

/** "2027-05-20" no fuso de Brasília — para preencher <input type="date">. */
export function toDateInput(date: Date | null | undefined) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function centsToInput(cents: number | null | undefined) {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Dias inteiros até a data (arredondado para cima); null sem data. */
export function daysUntil(date: Date | null | undefined, now = Date.now()) {
  return date ? Math.ceil((date.getTime() - now) / 864e5) : null;
}

export function mediaUrl(mediaId: string | null | undefined, fallback: string) {
  return mediaId ? `/media/${mediaId}` : fallback;
}
