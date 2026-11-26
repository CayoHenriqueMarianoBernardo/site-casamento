import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { makeInvitation } from "./db";

test("acessibilidade: envelope, site e login", async ({ page }, testInfo) => {
  const invite = await makeInvitation("Convidada Acessibilidade E2E");
  await page.goto(invite.path);
  await page.screenshot({ path: `artifacts/envelope-${testInfo.project.name}.png`, fullPage: true });
  const envelope = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(envelope.violations).toEqual([]);
  await page.getByRole("button", { name: "Abrir convite" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Nome completo")).toHaveValue("Convidada Acessibilidade E2E");
  await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); });
  await page.screenshot({ path: `artifacts/site-${testInfo.project.name}.png` });
  const site = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(site.violations).toEqual([]);
  await page.goto("/admin/login");
  const login = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(login.violations).toEqual([]);
});
