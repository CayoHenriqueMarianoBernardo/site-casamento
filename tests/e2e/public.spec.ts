import { expect, test } from "@playwright/test";
import { availableOf, createGift, sql, openInvitation } from "./db";

test.describe("site público", () => {
  test("hero mostra o casal, a foto principal e não exibe contagem sem data", async ({ page }) => {
    await sql(`UPDATE "SiteContent" SET "weddingDate" = NULL`);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ana");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Bruno");
    await expect(page.getByRole("img", { name: "Ana e Bruno" }).first()).toBeVisible();
    await expect(page.locator("#inicio").getByText("Data em breve", { exact: true })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    for (const id of ["historia", "grande-dia", "galeria", "presentes", "rsvp"]) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });

  test("galeria abre o lightbox", async ({ page }) => {
    await page.goto("/#galeria");
    await page.getByRole("button", { name: /Ampliar foto/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("reserva, consulta pelo link privado e cancelamento devolvem a disponibilidade", async ({ page }) => {
    const id = await createGift("Vaso E2E Reserva", 1);
    await openInvitation(page);
    const card = page.getByTestId("gift-card").filter({ hasText: "Vaso E2E Reserva" });
    await card.getByRole("button", { name: /Reservar presente/ }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("E-mail ou telefone").fill("ana@example.com");
    await dialog.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(page.getByTestId("reservation-success")).toBeVisible();
    const link = await page.getByTestId("reservation-link").inputValue();
    expect(link).toMatch(/\/reserva\/[A-Za-z0-9_-]{43}$/);
    expect(await availableOf(id)).toBe(0);

    await page.keyboard.press("Escape");
    await expect(card.getByRole("button", { name: "Já reservado" })).toBeDisabled();

    await page.goto(link);
    await expect(page.getByTestId("reservation-status")).toHaveText("Reserva ativa");
    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    await page.getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(page.getByTestId("reservation-status")).toHaveText("Reserva cancelada");
    await expect(page.getByRole("button", { name: "Cancelar reserva" })).toHaveCount(0);
    expect(await availableOf(id)).toBe(1);
  });

  test("dois convidados disputando a última unidade: só um consegue", async ({ browser }) => {
    const id = await createGift("Quadro E2E Disputado", 1);
    const [ctxA, ctxB] = await Promise.all([browser.newContext(), browser.newContext()]);
    const [a, b] = await Promise.all([ctxA.newPage(), ctxB.newPage()]);

    for (const [p, name] of [
      [a, "Convidado A"],
      [b, "Convidado B"],
    ] as const) {
      await openInvitation(p, name);
      await p.getByTestId("gift-card").filter({ hasText: "Quadro E2E Disputado" }).getByRole("button", { name: /Reservar presente/ }).click();
      const d = p.getByRole("dialog");
      await d.getByLabel("E-mail ou telefone").fill(`${name.replace(" ", "").toLowerCase()}@example.com`);
    }
    await Promise.all([a, b].map((p) => p.getByRole("dialog").getByRole("button", { name: "Confirmar reserva" }).click()));

    const outcome = async (p: typeof a) => {
      await expect(p.getByTestId("reservation-success").or(p.getByTestId("reservation-error"))).toBeVisible();
      return (await p.getByTestId("reservation-success").count()) > 0;
    };
    const results = await Promise.all([outcome(a), outcome(b)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await availableOf(id)).toBe(0);
    const [{ count }] = await sql<{ count: string }>(`SELECT count(*) FROM "Reservation" WHERE "giftId" = $1`, [id]);
    expect(Number(count)).toBe(1);
    await Promise.all([ctxA.close(), ctxB.close()]);
  });

  test("validação de reserva aparece para dados inválidos", async ({ page }) => {
    await createGift("Luminária E2E Validação", 1);
    await openInvitation(page);
    await page.getByTestId("gift-card").filter({ hasText: "Luminária E2E Validação" }).getByRole("button", { name: /Reservar presente/ }).click();
    const d = page.getByRole("dialog");
    await d.getByLabel("E-mail ou telefone").fill("invalido");
    await d.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(d.getByText("Informe um e-mail ou telefone válido")).toBeVisible();
  });

  test("RSVP confirma presença com acompanhantes", async ({ page }) => {
    await openInvitation(page, "Carla RSVP", "rsvp");
    const form = page.locator("#rsvp");
    await form.getByLabel("E-mail ou telefone").fill("(11) 91234-5678");
    await form.getByText("Vou com certeza").click();
    await form.getByLabel("Acompanhantes", { exact: true }).selectOption("2");
    await form.getByLabel("Nomes dos acompanhantes").fill("Ana, Bruno");
    await form.getByRole("button", { name: "Enviar confirmação" }).click();
    await expect(page.getByTestId("rsvp-success")).toContainText("Presença confirmada");
    const [row] = await sql<{ attending: boolean; companions: number }>(`SELECT attending, companions FROM "Rsvp" WHERE name = 'Carla RSVP'`);
    expect(row).toEqual({ attending: true, companions: 2 });
    await page.reload();
    await page.getByRole("button", { name: "Abrir convite" }).click();
    await expect(form.getByLabel("Acompanhantes", { exact: true })).toHaveValue("2");
    await form.getByText("Não poderei ir", { exact: true }).click();
    await form.getByRole("button", { name: "Enviar confirmação" }).click();
    await expect(page.getByTestId("rsvp-success")).toContainText("Obrigado por avisar");
    expect(await sql(`SELECT id FROM "Rsvp" WHERE name = 'Carla RSVP'`)).toHaveLength(1);
  });

  test("link de reserva inexistente retorna 404", async ({ page }) => {
    const res = await page.goto(`/reserva/${"x".repeat(43)}`);
    expect(res?.status()).toBe(404);
  });
});
