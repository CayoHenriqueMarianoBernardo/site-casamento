import { z } from "zod";

export const GIFT_CATEGORIES = [
  "COZINHA",
  "ELETRODOMESTICOS",
  "QUARTO",
  "BANHEIRO",
  "DECORACAO",
  "OUTROS",
] as const;

export const CATEGORY_LABELS: Record<(typeof GIFT_CATEGORIES)[number], string> = {
  COZINHA: "Cozinha",
  ELETRODOMESTICOS: "Eletrodomésticos",
  QUARTO: "Quarto",
  BANHEIRO: "Banheiro",
  DECORACAO: "Decoração",
  OUTROS: "Outros",
};

const trimmed = (max: number) => z.string().trim().max(max);
const required = (label: string, max: number) =>
  z.string().trim().min(1, `Informe ${label}`).max(max, `Máximo de ${max} caracteres`);
const optionalText = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v ? v : null));

/** E-mail ou telefone (8 a 15 dígitos). */
export const contactSchema = z
  .string()
  .trim()
  .min(1, "Informe um e-mail ou telefone")
  .max(120)
  .refine((v) => {
    if (v.includes("@")) return z.email().safeParse(v).success;
    const digits = v.replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15 && /^[\d\s()+-]+$/.test(v);
  }, "Informe um e-mail ou telefone válido");

export const reservationInputSchema = z.object({
  invitationToken: z.string().max(64).optional().default(""),
  giftId: z.string().trim().min(1).max(40),
  guestName: required("seu nome", 80).min(2, "Informe seu nome"),
  guestContact: contactSchema,
  message: optionalText(400),
  /** Honeypot anti-bot: precisa vir vazio. */
  website: z.string().max(0).optional().default(""),
});

export const rsvpInputSchema = z
  .object({
    invitationToken: z.string().max(64).optional().default(""),
    name: required("seu nome", 80).min(2, "Informe seu nome"),
    contact: contactSchema,
    attending: z.enum(["sim", "nao"], { error: "Escolha uma opção" }).transform((v) => v === "sim"),
    companions: z.coerce.number().int().min(0).max(10, "Máximo de 10 acompanhantes").default(0),
    companionNames: optionalText(400),
    message: optionalText(500),
    website: z.string().max(0).optional().default(""),
  })
  .transform((v) => (v.attending ? v : { ...v, companions: 0, companionNames: null }));

const priceSchema = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const plain = /^\d+([.,]\d{1,2})?$/.test(v);
    const grouped = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v);
    if (!plain && !grouped) {
      ctx.addIssue({ code: "custom", message: "Use um valor como 199,90 ou 1.299,90" });
      return z.NEVER;
    }
    const n = Number(v.includes(",") || grouped ? v.replace(/\./g, "").replace(",", ".") : v);
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
      ctx.addIssue({ code: "custom", message: "Preço inválido" });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

export const giftInputSchema = z.object({
  name: required("o nome", 120),
  description: trimmed(800).default(""),
  category: z.enum(GIFT_CATEGORIES, { error: "Escolha uma categoria" }),
  quantityTotal: z.coerce.number().int("Use um número inteiro").min(1, "Mínimo 1").max(999),
  price: priceSchema,
  status: z.enum(["PUBLISHED", "HIDDEN"]).default("PUBLISHED"),
  sortOrder: z.coerce.number().int().min(-9999).max(9999).default(0),
});

const urlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    try {
      const u = new URL(v);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      return u.toString();
    } catch {
      ctx.addIssue({ code: "custom", message: "Use um link completo (https://...)" });
      return z.NEVER;
    }
  });

const dateOrEmpty = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    // aceita "2027-05-20" ou "2027-05-20T16:00"; guardado como horário de Brasília
    if (!/^\d{4}-\d{2}-\d{2}(T([01]\d|2[0-3]):[0-5]\d)?$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Data inválida" });
      return z.NEVER;
    }
    const iso = v.length === 10 ? `${v}T12:00:00-03:00` : `${v}:00-03:00`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime()) || new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 10) !== v.slice(0, 10)) {
      ctx.addIssue({ code: "custom", message: "Data inválida" });
      return z.NEVER;
    }
    return d;
  });

const timeOrEmpty = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Use o formato HH:MM" });
      return z.NEVER;
    }
    return v;
  });

export const contentInputSchema = z.object({
  partnerOneName: required("o primeiro nome", 60),
  partnerTwoName: required("o segundo nome", 60),
  weddingDate: dateOrEmpty,
  heroMessage: required("a mensagem principal", 300),
  storyTitle: required("o título", 120),
  storyText: trimmed(4000).default(""),
  ceremonyTime: timeOrEmpty,
  ceremonyVenue: optionalText(120),
  ceremonyAddress: optionalText(240),
  ceremonyMapsUrl: urlOrEmpty,
  receptionTime: timeOrEmpty,
  receptionVenue: optionalText(120),
  receptionAddress: optionalText(240),
  receptionMapsUrl: urlOrEmpty,
  dressCode: optionalText(160),
  extraInfo: optionalText(1200),
  giftsIntro: required("a introdução da lista", 600),
  rsvpIntro: required("a introdução do RSVP", 600),
  rsvpDeadline: dateOrEmpty,
  footerMessage: required("a mensagem do rodapé", 300),
  whatsappMessage: required("a mensagem do WhatsApp", 1000).refine(v => v.includes("{link}"), "Inclua {link} para enviar o convite individual."),
});

export const timelineInputSchema = z.object({
  dateLabel: required("a data/época", 60),
  title: required("o título", 120),
  description: trimmed(600).default(""),
  sortOrder: z.coerce.number().int().min(-9999).max(9999).default(0),
});

export const loginSchema = z.object({
  email: z.email("E-mail inválido").trim().toLowerCase().max(160),
  password: z.string().min(1, "Informe a senha").max(200),
});

export const guestInputSchema = z.object({
  name: required("o nome do convidado", 80).min(2),
  contact: contactSchema,
  maxCompanions: z.coerce.number().int().min(0).max(10).default(0),
});

export type ReservationInput = z.input<typeof reservationInputSchema>;
export type RsvpInput = z.input<typeof rsvpInputSchema>;
export type GiftInput = z.output<typeof giftInputSchema>;
export type ContentInput = z.output<typeof contentInputSchema>;
