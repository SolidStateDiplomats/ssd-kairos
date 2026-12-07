import { expect, test, type Page } from "@playwright/test";

test.beforeEach(({ }, info) => {
  info.skip(info.project.name !== "mobile", "Le contrôle de marge se fait à 390 px.");
});

async function ouvrirJourUn(page: Page, question: RegExp) {
  await page.goto("/");
  await page.getByRole("link", { name: question }).first().click();
  await expect(page).toHaveURL(/\/question\//);
  const jour = page.locator("a[href^='/jour/']").filter({ has: page.locator("span.rounded-full", { hasText: /^1$/ }) });
  await jour.first().click();
  await expect(page).toHaveURL(/\/jour\/[0-9a-f-]{36}/);
  await page.getByRole("heading", { name: "Où", exact: true }).scrollIntoViewIfNeeded();
}

async function margeEtCarte(page: Page) {
  await expect(page.locator("[data-carte-absente]")).toHaveCount(0);
  await expect(page.locator("[data-carte-jour] .leaflet-container")).toBeVisible();
  const mesure = await page.evaluate(() => {
    const style = (id: string) => {
      const element = document.getElementById(id);
      return element ? getComputedStyle(element).paddingLeft : "";
    };
    return {
      ou: style("ou"),
      quand: style("quand"),
      debord: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  expect(mesure.ou).toBe(mesure.quand);
  expect(mesure.ou).not.toBe("0px");
  expect(mesure.debord).toBeLessThanOrEqual(1);
}

test("J1 Mongols : marge de Où et carte des lieux", async ({ page }) => {
  await ouvrirJourUn(page, /eurasie|cavaliers|mongol/i);
  await margeEtCarte(page);
  await expect(page.locator("[data-legende-trajet]")).toBeVisible();
});

test("un jour Égypte : marge de Où et carte des lieux", async ({ page }) => {
  await ouvrirJourUn(page, /égypte|egypte|fleuve qui fit/i);
  await margeEtCarte(page);
});
