import type { ContentInput } from "@/server/validation/schemas";

export const DEFAULT_HERO_IMAGE = { src: "/images/botanical-placeholder.svg", width: 1000, height: 1250 };
export const DEFAULT_STORY_IMAGE = { src: "/images/botanical-placeholder.svg", width: 1000, height: 1250 };

/** Valores iniciais — nomes vêm do casal; tudo que é desconhecido fica como placeholder editável. */
export const DEFAULT_CONTENT = {
  partnerOneName: "",
  partnerTwoName: "",
  weddingDate: null,
  heroMessage: "Entre flores, promessas e um amor que floresce todos os dias, convidamos você para celebrar conosco o início do nosso para sempre.",
  storyTitle: "Uma história que floresceu devagar",
  storyText: "",
  ceremonyTime: null,
  ceremonyVenue: null,
  ceremonyAddress: null,
  ceremonyMapsUrl: null,
  receptionTime: null,
  receptionVenue: null,
  receptionAddress: null,
  receptionMapsUrl: null,
  dressCode: null,
  extraInfo: null,
  giftsIntro:
    "Sua presença é o nosso maior presente. Se quiser nos ajudar a montar o nosso lar, escolha um item abaixo e reserve — assim ninguém repete o mesmo presente.",
  rsvpIntro: "Queremos muito celebrar com você. Confirme sua presença para organizarmos cada detalhe com carinho.",
  rsvpDeadline: null,
  footerMessage: "Feito com amor, flores e muita gratidão.",
  whatsappMessage: "Olá, {convidado}! {casal} convidam você para celebrar nosso casamento. Abra seu convite: {link} — Com carinho, Nosso Dia",
} satisfies ContentInput;

