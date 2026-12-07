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

const NOEUDS_MONGOLS_VUE = [
  "Des demeures rondes en feutre, parfois sur chariot",
  "Un camp qui ressemble à une ville",
  "Qui fait quoi : les femmes et les hommes",
  "Baatu, Scatay, Sartach : épouses, chariots, troupeaux",
];

test("la page question Mongols n'a aucun nœud, ni dans le HTML ni dans le payload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /eurasie|cavaliers/i }).click();
  await expect(page).toHaveURL(/\/question\//);
  const html = await page.content();
  expect(html).not.toContain("Les fils de la semaine");
  expect(html).not.toContain("Qui sont-ils ?");
  expect(html).not.toContain('id="fils-semaine"');
  for (const titre of NOEUDS_MONGOLS_VUE) expect(html).not.toContain(titre);
  await sansDebordement(page);
});

test("le J1 Mongols montre ses fils publiés, la carte, et ne déborde pas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /eurasie|cavaliers/i }).click();
  const rangs = await page.locator("a[href^='/jour/'] span.rounded-full").allTextContents();
  const publies = new Set(rangs.map((rang) => Number(rang)).filter((rang) => Number.isInteger(rang)));
  expect(publies.has(1)).toBe(true);
  await page.locator("a[href^='/jour/']").filter({ has: page.locator("span.rounded-full", { hasText: /^1$/ }) }).first().click();
  await expect(page).toHaveURL(/\/jour\//);
  const html = await page.content();
  for (const rang of [2, 3, 4, 5, 6, 7]) {
    if (publies.has(rang)) continue;
    expect(html).not.toMatch(new RegExp(`Au jour ${rang}\\b`, "i"));
    expect(html).not.toMatch(new RegExp(`\\bJ${rang}\\b`));
  }
  expect(html).not.toContain("des jours 1 à 4");
  expect(html).not.toContain("aux jours 1, 3 et 7");
  const fils = page.locator("#fils");
  await expect(fils).toBeVisible();
  await expect(fils.getByRole("heading", { name: "Les fils qui relient ce jour aux autres" })).toBeVisible();
  await expect(fils.locator("li")).toHaveCount(12);
  const sommaire = page.getByRole("navigation", { name: "Sommaire" });
  await expect(sommaire.getByRole("link").last()).toHaveText("Les fils");
  const sources = await page.locator("#sources").boundingBox();
  const boite = await fils.boundingBox();
  expect(sources && boite && boite.y > sources.y).toBe(true);
  expect(citeJourFerme(await fils.innerText(), publies)).toBe(false);
  const marges = await page.evaluate(() => ({
    ou: getComputedStyle(document.getElementById("ou")!).paddingLeft,
    quand: getComputedStyle(document.getElementById("quand")!).paddingLeft,
  }));
  expect(marges.ou).toBe(marges.quand);
  expect(marges.ou).not.toBe("0px");
  const qui = page.locator("#qui");
  await expect(qui).toBeVisible();
  expect(await qui.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await expect(page.locator("[data-carte-absente]")).toHaveCount(0);
  await expect(page.locator("#ou .leaflet-container")).toBeVisible();
  await sansDebordement(page);
});
