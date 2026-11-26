import { expect, test } from "@playwright/test";
import { makeInvitation } from "./db";
import { E2E_ADMIN } from "../../playwright.config";

test.describe("responsividade", () => {
  test("sem rolagem horizontal e com menu móvel funcional", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const isMobile = (page.viewportSize()?.width ?? 1280) < 1024;
    if (isMobile) {
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Presentes" }).click();
      await expect(page.locator("#presentes")).toBeInViewport();
    } else {
      await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Presentes" })).toBeVisible();
    }
    await expect(page.getByTestId("gift-card").first()).toBeVisible();
  });

  test("painel funciona sem rolagem horizontal", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("E-mail", { exact: true }).fill(E2E_ADMIN.email);
    await page.getByLabel("Senha", { exact: true }).fill(E2E_ADMIN.password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/convidados");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("envelope com movimento e nome longo funciona a 320px", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 320, height: 740 });
    const invite = await makeInvitation("Convidada com um nome extenso para verificar o envelope em telas pequenas");
    await page.goto(invite.path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.getByRole("button", { name: "Abrir convite" }).click();
    await expect(page.locator("#inicio")).toBeVisible();
    await page.locator("#rsvp").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
});
