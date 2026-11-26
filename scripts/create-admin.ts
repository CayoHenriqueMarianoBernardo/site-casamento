/**
 * Cria ou redefine a senha de um administrador.
 * Uso: npx tsx scripts/create-admin.ts email@exemplo.com "Nome"   (a senha é lida de ADMIN_PASSWORD)
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const email = (process.argv[2] ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = process.argv[3] ?? process.env.ADMIN_NAME ?? "Administrador";
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 12) {
    throw new Error("Informe o e-mail e defina ADMIN_PASSWORD (mínimo 12 caracteres) no ambiente.");
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
  await db.adminUser.upsert({ where: { email }, create: { email, name, passwordHash }, update: { passwordHash, name } });
  await db.adminSession.deleteMany({ where: { user: { email } } });
  await db.$disconnect();
  console.log(`Administrador pronto: ${email}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
