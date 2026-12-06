import { expect, test, type Page } from "@playwright/test";

async function sansDebordement(page: Page) {
  const debord = await page.evaluate(() => {
    const racine = document.documentElement;
    return racine.scrollWidth > racine.clientWidth + 2;
  });
  expect(debord).toBe(false);
}

test("accueil, question et élément, sans défilement horizontal", async ({ page }, info) => {
  const dossier = "/opt/cursor/artifacts";
  const nom = info.project.name;

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Lire la question" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Les sept jours" })).toBeVisible();
  await expect(page.locator("article a[href^='/jour/']")).toHaveCount(7);
  await expect(page.getByRole("link", { name: "Voir la carte" })).toBeVisible();
  await expect(page.getByText("Une palette de roi")).toBeVisible();
  await expect(page.locator("article img").first()).toBeVisible();
  await expect(page.getByText("Illustration générée")).toBeVisible();
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/accueil-${nom}.png`, fullPage: true });

  await page.getByRole("link", { name: "Lire la question" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Les sept jours" })).toBeVisible();
  await expect(page.getByText("Dimanche")).toBeVisible();
  await expect(page.locator("a[href^='/jour/']").first()).toBeVisible();
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/question-${nom}.png`, fullPage: true });

  await page.locator("a[href^='/jour/']").first().click();
  await expect(page.getByRole("heading", { name: "Comprendre" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quand" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Où" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pourquoi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Qui" })).toBeVisible();
  const pourquoi = page.getByRole("region", { name: "Pourquoi" });
  const qui = page.getByRole("region", { name: "Qui" });
  await expect(pourquoi.getByText("Ouvrir", { exact: true })).toHaveCount(0);
  await expect(qui.getByText("Ouvrir", { exact: true })).toHaveCount(0);
  await expect(pourquoi.getByRole("link").first()).toBeVisible();
  await expect(page.getByText("→").first()).toBeVisible();
  await page.locator("details summary").first().click();
  await expect(page.locator("details[open]").first()).toBeVisible();
  await expect(page.locator("#sources")).toBeVisible();
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/element-${nom}.png`, fullPage: true });
});
