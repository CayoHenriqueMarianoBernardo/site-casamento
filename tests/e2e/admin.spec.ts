import { expect, test, type Page } from "@playwright/test";
import { E2E_ADMIN } from "../../playwright.config";
import { availableOf, createGift, sql } from "./db";
import sharp from "sharp";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email);
  await page.getByLabel("Senha").fill(E2E_ADMIN.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("painel administrativo", () => {
  test("bloqueia acesso sem login (páginas e exportação)", async ({ page, request }) => {
    for (const path of ["/admin", "/admin/presentes", "/admin/conteudo", "/admin/reservas"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
    }
    const csv = await request.get("/api/admin/convidados.csv", { maxRedirects: 0 });
    expect([307, 401]).toContain(csv.status());

    // cookie forjado não dá acesso
    await page.context().addCookies([{ name: "nd_admin", value: "forjado".repeat(6), url: "http://localhost:3100" }]);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("recusa senha incorreta", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("E-mail").fill(E2E_ADMIN.email);
    await page.getByLabel("Senha").fill("senha-errada");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  });

  test("login, dashboard com indicadores e logout", async ({ page }) => {
    await login(page);
    const sessionCookie = (await page.context().cookies()).find(cookie => cookie.name === "nd_admin");
    expect(sessionCookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
    await expect(page.getByTestId("stat-card")).toHaveCount(4);
    await expect(page.getByText("Reservas por status")).toBeVisible();
    await page.getByRole("button", { name: "Sair" }).first().click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("sessão expirada não acessa dados administrativos", async ({ page }) => {
    await login(page);
    await sql(`UPDATE "AdminSession" SET "expiresAt" = now() - interval '1 minute'`);
    await page.goto("/admin/reservas");
    await expect(page).toHaveURL(/\/admin\/login$/);
    const csv = await page.request.get("/api/admin/convidados.csv", { maxRedirects: 0 });
    expect(csv.status()).toBe(401);
  });

  test("CRUD de presente reflete no site público", async ({ page }) => {
    await login(page);
    await page.goto("/admin/presentes/novo");
    await page.getByLabel("Nome do presente").fill("Cafeteira E2E CRUD");
    await page.getByLabel("Descrição").fill("Criada pelo teste de CRUD");
    await page.getByLabel("Categoria").selectOption("COZINHA");
    await page.getByLabel("Quantidade total").fill("2");
    await page.getByLabel(/Valor de referência/).fill("199,90");
    await page.getByRole("button", { name: "Salvar presente" }).click();
    await expect(page.getByText("Presente salvo.")).toBeVisible();

    await page.goto("/#presentes");
    const card = page.getByTestId("gift-card").filter({ hasText: "Cafeteira E2E CRUD" });
    await expect(card).toContainText("R$ 199,90");
    await expect(card.getByTestId("gift-availability")).toContainText("2 de 2");

    // editar
    await page.goto("/admin/presentes?q=Cafeteira+E2E");
    await page.getByTestId("admin-gift-row").first().click();
    await page.getByLabel("Nome do presente").fill("Cafeteira E2E Editada");
    await page.getByRole("button", { name: "Salvar presente" }).click();
    await expect(page.getByText("Presente salvo.")).toBeVisible();

    // ocultar → some do site
    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(page.getByRole("button", { name: "Publicar" })).toBeVisible();
    await page.goto("/#presentes");
    await expect(page.getByTestId("gift-card").filter({ hasText: "Cafeteira E2E Editada" })).toHaveCount(0);

    // excluir (sem reservas)
    await page.goto("/admin/presentes?q=Cafeteira+E2E");
    await page.getByTestId("admin-gift-row").first().click();
    await page.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("button", { name: "Confirmar exclusão" }).click();
    await expect(page.getByText("Presente excluído.")).toBeVisible();
    const rows = await sql(`SELECT id FROM "Gift" WHERE name LIKE 'Cafeteira E2E%'`);
    expect(rows).toHaveLength(0);
  });

  test("marcar como recebido e cancelar reserva pelo painel", async ({ page }) => {
    const id = await createGift("Toalhas E2E Painel", 2);
    for (const n of [1, 2]) {
      await sql(
        `INSERT INTO "Reservation" (id, "giftId", "guestName", "guestContact", "tokenHash") VALUES ($1, $2, $3, $4, $5)`,
        [`res${n}${id}`, id, `Hóspede ${n}`, `h${n}@example.com`, `hash-${n}-${id}`],
      );
    }
    await sql(`UPDATE "Gift" SET "quantityAvailable" = 0 WHERE id = $1`, [id]);

    await login(page);
    await page.goto("/admin/reservas?q=Toalhas+E2E");
    const rows = page.getByTestId("admin-reservation-row");
    await expect(rows).toHaveCount(2);

    await rows.filter({ hasText: "Hóspede 1" }).getByRole("button", { name: "Recebido" }).click();
    await expect(rows.filter({ hasText: "Hóspede 1" }).getByText("Recebido", { exact: true })).toBeVisible();

    page.once("dialog", (d) => d.accept());
    await rows.filter({ hasText: "Hóspede 2" }).getByRole("button", { name: "Cancelar" }).click();
    await expect(rows.filter({ hasText: "Hóspede 2" }).getByText("Cancelada")).toBeVisible();
    expect(await availableOf(id)).toBe(1);
  });

  test("edição de conteúdo aparece no site sem mudar código", async ({ page }) => {
    await login(page);
    await page.goto("/admin/conteudo");
    await page.getByLabel("Data do casamento").fill("2030-09-14");
    await page.getByLabel("Local").first().fill("Capela do Jardim (teste)");
    await page.getByLabel("Endereço").first().fill("Rua das Oliveiras, 100");
    await page.getByLabel("Mensagem do WhatsApp", { exact: true }).fill("Olá, {convidado}! Convite de {casal}: {link} — Nosso Dia");
    await page.getByRole("button", { name: "Salvar conteúdo" }).click();
    await expect(page.getByText("Conteúdo salvo e publicado.")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("timer")).toBeVisible();
    await expect(page.locator("#inicio")).toContainText("14 de setembro de 2030");
    await expect(page.locator("#grande-dia")).toContainText("Capela do Jardim (teste)");
    await expect(page.locator("#grande-dia").getByRole("link", { name: "Abrir no Google Maps" }).first()).toHaveAttribute("href", /google\.com\/maps/);
  });

  test("upload de foto é normalizado e publicado com persistência", async ({ page }) => {
    await login(page);
    await page.goto("/admin/conteudo");
    const buffer = await sharp({ create: { width: 120, height: 180, channels: 3, background: "#8fae86" } }).png().toBuffer();
    await page.locator('input[type="file"][name="image"]').first().setInputFiles({ name: "foto-teste.png", mimeType: "image/png", buffer });
    await page.getByRole("button", { name: "Enviar", exact: true }).click();
    await expect(page.getByText("Foto atualizada no site.", { exact: true })).toBeVisible();
    const [content] = await sql<{ heroImageId: string }>(`SELECT "heroImageId" FROM "SiteContent" WHERE id=1`);
    expect(content.heroImageId).toBeTruthy();
    const image = await page.request.get(`/media/${content.heroImageId}`);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/webp");
    await page.goto("/");
    await expect(page.locator("#inicio img")).toHaveAttribute("src", new RegExp(content.heroImageId));
  });

  test("lista de convidados e exportação CSV", async ({ page }) => {
    await sql(`INSERT INTO "Rsvp" (id, name, contact, attending, companions) VALUES ('rsvpe2e1', 'Bruno CSV', 'bruno@example.com', true, 1)`);
    await login(page);
    await page.goto("/admin/convidados");
    await expect(page.getByTestId("rsvp-row").filter({ hasText: "Bruno CSV" })).toBeVisible();
    const res = await page.request.get("/api/admin/convidados.csv");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/csv");
    expect(await res.text()).toContain("Bruno CSV");
  });
});
