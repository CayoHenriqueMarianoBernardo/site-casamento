import pg from "pg";
import { createHmac, createHash, randomBytes } from "node:crypto";
import type { Page } from "@playwright/test";

/** Acesso direto ao banco de teste para preparar cenários e conferir o estado real. */
export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  try {
    return (await client.query(text, params)).rows as T[];
  } finally {
    await client.end();
  }
}

export async function createGift(name: string, quantity: number) {
  const id = `e2e${Math.random().toString(36).slice(2, 14)}`;
  await sql(
    `INSERT INTO "Gift" (id, name, description, category, "quantityTotal", "quantityAvailable", status, "sortOrder", "updatedAt")
     VALUES ($1, $2, 'Criado pelo teste', 'DECORACAO', $3, $3, 'PUBLISHED', -100, now())`,
    [id, name, quantity],
  );
  return id;
}

export async function availableOf(id: string) {
  const [row] = await sql<{ quantityAvailable: number }>(`SELECT "quantityAvailable" FROM "Gift" WHERE id = $1`, [id]);
  return row.quantityAvailable;
}

export async function makeInvitation(name = "Convidado E2E", maxCompanions = 3) {
  const id = `e2e${randomBytes(10).toString("hex")}`;
  const nonce = randomBytes(32).toString("base64url");
  const token = createHmac("sha256", "e2e-".padEnd(48, "s")).update(`nosso-dia:invite:${id}:${nonce}`).digest("base64url");
  await sql(`INSERT INTO "Guest" (id, name, contact, "maxCompanions", "inviteNonce", "inviteHash", "updatedAt") VALUES ($1,$2,$3,$4,$5,$6,now())`, [id, name, "11912345678", maxCompanions, nonce, createHash("sha256").update(token).digest("hex")]);
  return { id, token, path: `/convite/${token}` };
}

export async function openInvitation(page: Page, name = "Convidado E2E", anchor = "presentes") {
  const invite = await makeInvitation(name);
  await page.goto(invite.path);
  await page.getByRole("button", { name: "Abrir convite" }).click();
  await page.locator(`#${anchor}`).scrollIntoViewIfNeeded();
  return invite;
}
