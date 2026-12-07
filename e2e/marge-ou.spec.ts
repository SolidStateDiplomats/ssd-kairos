import { expect, test, type Page } from "@playwright/test";

test.beforeEach(({ }, info) => {
  info.skip(info.project.name !== "mobile", "Le contrôle se fait à 390 px.");
});

async function ouvrirJour(page: Page, question: RegExp, numero: string) {
  await page.goto("/");
  await page.getByRole("link", { name: question }).first().click();
  await expect(page).toHaveURL(/\/question\//);
  const jour = page.locator("a[href^='/jour/']").filter({ has: page.locator("span.rounded-full", { hasText: new RegExp(`^${numero}$`) }) });
  await jour.first().click();
  await expect(page).toHaveURL(/\/jour\/[0-9a-f-]{36}/);
  await page.getByRole("heading", { name: "Où", exact: true }).scrollIntoViewIfNeeded();
}

async function carteSansDebordement(page: Page) {
  await expect(page.locator("[data-carte-absente]")).toHaveCount(0);
  await expect(page.locator("[data-carte-jour] .leaflet-container")).toBeVisible();
  const debord = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(debord).toBeLessThanOrEqual(1);
}

test("J1 Mongols : carte des lieux, sans défilement horizontal", async ({ page }) => {
  await ouvrirJour(page, /eurasie|cavaliers|mongol/i, "1");
  await carteSansDebordement(page);
  await expect(page.locator("[data-legende-trajet]")).toBeVisible();
});

test("J2 Égypte : carte des lieux, sans défilement horizontal", async ({ page }) => {
  await ouvrirJour(page, /égypte|egypte|fleuve qui fit/i, "2");
  await carteSansDebordement(page);
});
