import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

function variableLocale(nom: string): string | null {
  const directe = process.env[nom]?.trim();
  if (directe) return directe;
  try {
    const ligne = readFileSync(".env.local", "utf8")
      .split("\n")
      .find((entree) => entree.startsWith(`${nom}=`));
    return ligne?.slice(nom.length + 1).trim().replace(/^"|"$/g, "") || null;
  } catch {
    return null;
  }
}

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

test("la page question Égypte aligne ses blocs sur la vue", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /fleuve qui fit un État/i }).click();
  await expect(page).toHaveURL(/\/question\/[0-9a-f-]{36}/);
  const questionId = new URL(page.url()).pathname.split("/").pop() ?? "";
  const blocs = page.locator("#fils-semaine [data-bloc]");
  await expect(blocs).toHaveCount(3);
  await expect(blocs.locator("h3")).toHaveText(["Qui sont-ils ?", "Quand ?", "Ce qu'ils ont fait"]);
  for (const bloc of await blocs.all()) await expect(bloc.locator("li")).not.toHaveCount(0);
  const url = variableLocale("NEXT_PUBLIC_SUPABASE_URL")?.replace(/\/$/, "");
  const cle = variableLocale("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  expect(url && cle).toBeTruthy();
  const reponse = await page.request.get(
    `${url}/rest/v1/v_question_noeuds?select=noeud_id&question_id=eq.${questionId}&affichage_rang=not.is.null`,
    { headers: { apikey: cle!, Authorization: `Bearer ${cle}`, Accept: "application/json" } },
  );
  expect(reponse.ok()).toBeTruthy();
  const lignes = (await reponse.json()) as unknown[];
  await expect(page.locator("#fils-semaine li")).toHaveCount(lignes.length);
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
