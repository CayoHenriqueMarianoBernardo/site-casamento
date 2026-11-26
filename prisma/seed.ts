/**
 * Inicialização do Nosso Dia, sem dados do casal inventados.
 * Exemplos exigem SEED_EXAMPLES=1 e APP_ENV=development/test.
 * - Administrador criado a partir de ADMIN_EMAIL / ADMIN_PASSWORD do ambiente (nunca fixo no código).
 * Idempotente: não sobrescreve o que já foi editado pelo painel.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "@node-rs/argon2";
import { PrismaClient, type GiftCategory } from "../src/generated/prisma/client";
import { DEFAULT_CONTENT } from "../src/lib/defaults";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const DEMO_GIFTS: { name: string; description: string; category: GiftCategory; qty: number; price?: number }[] = [
  { name: "Jogo de panelas antiaderente", description: "Conjunto com 5 peças para os primeiros jantares a dois.", category: "COZINHA", qty: 1, price: 489 },
  { name: "Jogo de taças de cristal", description: "Seis taças para brindar todas as conquistas.", category: "COZINHA", qty: 2, price: 220 },
  { name: "Aparelho de jantar 30 peças", description: "Porcelana branca com borda delicada.", category: "COZINHA", qty: 1, price: 610 },
  { name: "Conjunto de facas do chef", description: "Facas forjadas com cepo de madeira.", category: "COZINHA", qty: 1, price: 350 },
  { name: "Air fryer", description: "Capacidade de 5 litros, para receitas rápidas no dia a dia.", category: "ELETRODOMESTICOS", qty: 1, price: 520 },
  { name: "Cafeteira espresso", description: "Para os cafés de domingo de manhã.", category: "ELETRODOMESTICOS", qty: 1, price: 890 },
  { name: "Liquidificador de alta potência", description: "Sucos, vitaminas e molhos com facilidade.", category: "ELETRODOMESTICOS", qty: 1, price: 280 },
  { name: "Jogo de cama casal 400 fios", description: "Percal de algodão em tom marfim.", category: "QUARTO", qty: 2, price: 360 },
  { name: "Manta de tricô", description: "Manta macia em tom verde sálvia.", category: "QUARTO", qty: 1, price: 190 },
  { name: "Jogo de toalhas felpudas", description: "Kit com 4 peças de banho e rosto.", category: "BANHEIRO", qty: 3, price: 210 },
  { name: "Kit de organização para banheiro", description: "Porta-escovas, saboneteira e bandeja em cerâmica.", category: "BANHEIRO", qty: 1, price: 140 },
  { name: "Vaso de cerâmica artesanal", description: "Peça única para flores secas na sala.", category: "DECORACAO", qty: 1, price: 170 },
  { name: "Quadro botânico emoldurado", description: "Ilustração de folhagens para a nova casa.", category: "DECORACAO", qty: 2, price: 240 },
  { name: "Luminária de mesa", description: "Luz quente para as noites de leitura.", category: "DECORACAO", qty: 1 },
  { name: "Kit de jardinagem", description: "Ferramentas e vasos para começar a nossa horta.", category: "OUTROS", qty: 1, price: 160 },
  { name: "Cesta de piquenique", description: "Para os passeios de fim de semana.", category: "OUTROS", qty: 1, price: 230 },
];

const DEMO_TIMELINE = [
  { dateLabel: "[Data de exemplo]", title: "O primeiro encontro", description: "Edite este marco pelo painel: onde e como tudo começou." },
  { dateLabel: "[Data de exemplo]", title: "O primeiro sim", description: "O início oficial do namoro." },
  { dateLabel: "[Data de exemplo]", title: "O pedido", description: "Conte como foi o pedido de casamento." },
  { dateLabel: "[Data de exemplo]", title: "O grande dia", description: "E agora, o começo do para sempre." },
];

async function main() {
  const examples = process.env.SEED_EXAMPLES === "1";
  if (examples && !["development", "test"].includes(process.env.APP_ENV ?? "")) {
    throw new Error("Dados fictícios só são permitidos em development/test com SEED_EXAMPLES=1.");
  }
  await db.siteContent.upsert({ where: { id: 1 }, create: { id: 1, ...DEFAULT_CONTENT, ...(examples ? { partnerOneName: "Ana", partnerTwoName: "Bruno", storyText: "História criada exclusivamente para testes." } : {}) }, update: {} });

  if (examples && (await db.timelineEvent.count()) === 0) {
    await db.timelineEvent.createMany({ data: DEMO_TIMELINE.map((t, i) => ({ ...t, sortOrder: i })) });
  }

  if (examples && (await db.galleryImage.count()) === 0) {
    await db.galleryImage.createMany({
      data: [
        { staticSrc: "/images/botanical-placeholder.svg", alt: "Ilustração botânica de exemplo", width: 1000, height: 1250, sortOrder: 0 },
        { staticSrc: "/images/botanical-placeholder.svg", alt: "Ilustração botânica de exemplo", width: 1000, height: 1250, sortOrder: 1 },
      ],
    });
  }

  if (examples && (await db.gift.count({ where: { isDemo: true } })) === 0) {
    await db.gift.createMany({
      data: DEMO_GIFTS.map((g, i) => ({
        name: g.name,
        description: g.description,
        category: g.category,
        quantityTotal: g.qty,
        quantityAvailable: g.qty,
        priceCents: g.price ? g.price * 100 : null,
        isDemo: true,
        sortOrder: i,
      })),
    });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12) throw new Error("ADMIN_PASSWORD precisa ter ao menos 12 caracteres.");
    const exists = await db.adminUser.findUnique({ where: { email } });
    if (!exists) {
      await db.adminUser.create({
        data: {
          email,
          name: process.env.ADMIN_NAME?.trim() || "Administrador",
          passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }),
        },
      });
      console.log(`Administrador criado: ${email}`);
    }
  } else {
    console.log("ADMIN_EMAIL/ADMIN_PASSWORD ausentes — nenhum administrador criado.");
  }

  console.log(examples ? "Fixtures de teste criadas." : "Inicialização sem dados fictícios concluída.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
