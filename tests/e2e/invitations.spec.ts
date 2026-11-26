import { expect, test } from "@playwright/test";
import { E2E_ADMIN } from "../../playwright.config";
import { makeInvitation, sql } from "./db";

test("cadastro, edição, cópia, WhatsApp, envelope, revogação e exclusão", async ({ page, browser }) => {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail", { exact: true }).fill(E2E_ADMIN.email);
  await page.getByLabel("Senha", { exact: true }).fill(E2E_ADMIN.password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/convidados");
  const create = page.getByTestId("guest-editor").filter({ has: page.getByRole("heading", { name: "Cadastrar convidado", exact: true }) });
  await create.getByLabel("Nome do convidado", { exact: true }).fill("Mariana Convite E2E");
  await create.getByLabel("Contato do convidado", { exact: true }).fill("11912345678");
  await create.getByLabel("Limite de acompanhantes").fill("2");
  await create.getByRole("button", { name: "Cadastrar convidado", exact: true }).click();
  const guest = page.getByTestId("guest-editor").filter({ has: page.getByRole("heading", { name: "Mariana Convite E2E", exact: true }) });
  await expect(guest).toBeVisible();
  await guest.getByLabel("Nome do convidado", { exact: true }).fill("Mariana Editada E2E");
  await guest.getByRole("button", { name: "Salvar convidado", exact: true }).click();
  const edited = page.getByTestId("guest-editor").filter({ has: page.getByRole("heading", { name: "Mariana Editada E2E", exact: true }) });
  await edited.getByRole("button", { name: "Gerar convite", exact: true }).click();
  const linkInput = edited.getByLabel("Link individual", { exact: true });
  await expect(linkInput).toHaveValue(/http:\/\/localhost:3100\/convite\/[\w-]{43}/);
  const link = await linkInput.inputValue();
  const whatsapp = new URL(await edited.getByRole("link", { name: "Abrir WhatsApp" }).getAttribute("href") || "");
  expect(whatsapp.pathname).toBe("/5511912345678");
  expect(whatsapp.searchParams.get("text")).toContain(link);
  expect(whatsapp.searchParams.get("text")).toContain("Mariana Editada E2E");
  expect(whatsapp.searchParams.get("text")).toContain("Nosso Dia");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await edited.getByRole("button", { name: "Copiar convite", exact: true }).click();
  await expect(edited.getByRole("status")).toContainText("Link copiado");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await page.reload();
  await expect(linkInput).toHaveValue(link);

  const visitor = await browser.newContext();
  const invitePage = await visitor.newPage();
  await invitePage.goto(link);
  await expect(invitePage.getByRole("heading", { name: "Mariana Editada E2E", exact: true })).toBeVisible();
  await invitePage.getByRole("button", { name: "Abrir convite" }).click();
  await expect(invitePage.getByLabel("Nome completo")).toHaveValue("Mariana Editada E2E");
  await invitePage.goto("/admin/convidados");
  await expect(invitePage).toHaveURL(/\/admin\/login$/);
  // Replay a real admin mutation with a forged cookie (passes the optimistic Proxy).
  const mutation = page.waitForRequest(req => req.method() === "POST" && !!req.headers()["next-action"]);
  await edited.getByLabel("Contato do convidado", { exact: true }).fill("11999998888");
  await edited.getByRole("button", { name: "Salvar convidado", exact: true }).click();
  const captured = await mutation;
  await expect(edited.getByRole("status")).toContainText("Alteração salva");
  const response = await visitor.request.post("http://localhost:3100/admin/convidados", {
    headers: { "next-action": captured.headers()["next-action"], "content-type": captured.headers()["content-type"], origin: "http://localhost:3100", cookie: "nd_admin=forged-session-token-for-backend-test" },
    data: captured.postDataBuffer()!, maxRedirects: 0,
  });
  const denial = (response.headers()["x-action-redirect"] || response.headers().location || "") + await response.text();
  expect(denial).toContain("/admin/login");
  const csrf = await page.request.post("http://localhost:3100/admin/convidados", {
    headers: { "next-action": captured.headers()["next-action"], "content-type": captured.headers()["content-type"], origin: "https://invalid.example" },
    data: captured.postDataBuffer()!, maxRedirects: 0,
  });
  expect([403, 500]).toContain(csrf.status());
  await edited.getByText("Gerenciar confirmação de presença", { exact: true }).click();
  await edited.getByLabel("Acompanhantes confirmados", { exact: true }).fill("1");
  await edited.getByLabel("Nomes dos acompanhantes", { exact: true }).fill("Acompanhante E2E");
  await edited.getByRole("button", { name: "Salvar confirmação", exact: true }).click();
  await expect(edited).toContainText("Presença confirmada · 2 pessoa(s)");

  page.once("dialog", d => d.accept());
  await edited.getByRole("button", { name: "Revogar convite", exact: true }).click();
  await expect(edited).toContainText("Convite revogado");
  expect((await invitePage.goto(link))?.status()).toBe(404);
  // The guest can be deleted; the revoked URL remains unusable.
  page.once("dialog", d => d.accept());
  await edited.getByRole("button", { name: "Excluir convidado", exact: true }).click();
  await expect(edited).toHaveCount(0);
  expect(await sql(`SELECT id FROM "Guest" WHERE name = 'Mariana Editada E2E'`)).toHaveLength(0);
  await visitor.close();
});

test("convite inválido retorna 404 e não expõe contatos", async ({ page, request }) => {
  const invite = await makeInvitation("Privado E2E");
  const response = await request.get(invite.path);
  expect(await response.text()).not.toContain("11912345678");
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response.headers()["x-robots-tag"]).toContain("noindex");
  expect((await page.goto(`/convite/${"a".repeat(43)}`))?.status()).toBe(404);
});
