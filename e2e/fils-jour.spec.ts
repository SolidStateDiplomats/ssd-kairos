import { expect, test, type Page } from "@playwright/test";

test.beforeEach(({ }, info) => {
  info.skip(info.project.name !== "mobile", "Le contrôle se fait à 390 px.");
});

function citeJourFerme(texte: string, publies: ReadonlySet<number>): boolean {
  const cites = new Set<number>();
  for (const correspondance of texte.matchAll(/\bJ(\d+)\b/gi)) cites.add(Number(correspondance[1]));
  for (const correspondance of texte.matchAll(/\bjours?\s+(\d+(?:\s*(?:,|et|à)\s*\d+)*)/gi)) {
    const morceau = correspondance[1];
    const nombres = [...morceau.matchAll(/\d+/g)].map((piece) => Number(piece[0]));
    if (morceau.includes("à") && nombres.length >= 2) {
      for (let rang = Math.min(nombres[0], nombres[nombres.length - 1]); rang <= Math.max(nombres[0], nombres[nombres.length - 1]); rang += 1) {
        cites.add(rang);
      }
    } else {
      for (const rang of nombres) cites.add(rang);
    }
  }
  return [...cites].some((rang) => !publies.has(rang));
}

async function sansDebordement(page: Page) {
  const debord = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(debord).toBeLessThanOrEqual(1);
}

test("la page question n'a pas de nœuds", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /eurasie|cavaliers/i }).click();
  await expect(page.getByRole("heading", { name: "Les fils qui relient ce jour aux autres" })).toHaveCount(0);
  await expect(page.locator("#fils")).toHaveCount(0);
  const texte = await page.locator("article").innerText();
  expect(texte).not.toMatch(/Au jour \d/i);
  expect(texte).not.toMatch(/des jours \d/i);
  expect(texte).not.toContain("Verrouillé");
  await sansDebordement(page);
});

test("les fils du J1 Mongols sont en bas et ne citent pas un jour futur", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /eurasie|cavaliers/i }).click();
  const rangs = await page.locator("a[href^='/jour/'] span.rounded-full").allTextContents();
  const publies = new Set(rangs.map((rang) => Number(rang)).filter((rang) => Number.isInteger(rang)));
  expect(publies.size).toBeGreaterThan(0);
  await page.locator("a[href^='/jour/']").filter({ has: page.locator("span.rounded-full", { hasText: /^1$/ }) }).first().click();
  await expect(page).toHaveURL(/\/jour\//);
  const sommaire = page.getByRole("navigation", { name: "Sommaire" });
  const liens = sommaire.getByRole("link");
  await expect(liens.last()).toHaveText("Les fils");
  const fils = page.locator("#fils");
  await expect(fils).toBeVisible();
  await expect(fils.getByRole("heading", { name: "Les fils qui relient ce jour aux autres" })).toBeVisible();
  const sources = await page.locator("#sources").boundingBox();
  const boite = await fils.boundingBox();
  expect(sources && boite && boite.y > sources.y).toBe(true);
  const qui = page.locator("#qui");
  if (await qui.count()) {
    const quiBoite = await qui.boundingBox();
    expect(quiBoite && boite && boite.y > quiBoite.y).toBe(true);
    expect(await qui.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  }
  expect(citeJourFerme(await fils.innerText(), publies)).toBe(false);
  await expect(page.locator("[data-carte-absente]")).toHaveCount(0);
  await expect(page.locator("#ou .leaflet-container")).toBeVisible();
  await sansDebordement(page);
});
