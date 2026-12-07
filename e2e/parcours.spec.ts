import { expect, test, type Page } from "@playwright/test";

async function sansDebordement(page: Page) {
  const debord = await page.evaluate(() => {
    const racine = document.documentElement;
    return racine.scrollWidth > racine.clientWidth + 2;
  });
  expect(debord).toBe(false);
}

async function imageAussiLargeQueLeTitre(page: Page) {
  const mesures = await page.evaluate(() => {
    const image = document.querySelector("article img[fetchpriority='high']");
    const titre = image?.closest("article")?.querySelector("h1") ?? null;
    if (!(image instanceof HTMLImageElement) || !(titre instanceof HTMLElement)) return null;
    const boiteImage = image.getBoundingClientRect();
    const boiteTitre = titre.getBoundingClientRect();
    const style = getComputedStyle(image);
    return {
      image: boiteImage.width,
      titre: boiteTitre.width,
      imageAuDessus: boiteImage.bottom <= boiteTitre.top + 1,
      ratio: boiteImage.width / boiteImage.height,
      objectFit: style.objectFit,
      filter: style.filter,
    };
  });
  expect(mesures).not.toBeNull();
  if (!mesures) return;
  expect(mesures.image).toBeGreaterThanOrEqual(mesures.titre - 1);
  expect(mesures.imageAuDessus).toBe(true);
  expect(mesures.ratio).toBeGreaterThan(1.7);
  expect(mesures.ratio).toBeLessThan(1.85);
  expect(mesures.objectFit).toBe("contain");
  expect(mesures.filter).toBe("none");
}

test("accueil, question et élément, sans défilement horizontal", async ({ page }, info) => {
  const dossier = "/opt/cursor/artifacts";
  const nom = info.project.name;

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Questions" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Carte du monde" })).toBeVisible();
  const egypte = page.getByRole("link", { name: /fleuve qui fit un État/i });
  await expect(egypte).toBeVisible();
  await expect(page.getByText("Illustration générée")).toHaveCount(0);
  await expect(page.locator("[alt*='Illustration générée'], [aria-label*='Illustration générée'], [title*='Illustration générée']")).toHaveCount(0);
  const cartes = page.locator("article a[href^='/question/']");
  await expect(page.locator("article [data-epoque]")).toHaveCount(await cartes.count());
  await expect(egypte.locator("[data-epoque]")).toHaveText("Vallée du Nil");
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/accueil-${nom}.png`, fullPage: true });

  await egypte.click();
  await expect(page).toHaveURL(/\/question\//);
  const epoqueQuestion = page.locator("article p[data-epoque]");
  await expect(page.getByText("Illustration générée")).toHaveCount(0);
  await expect(page.locator("[alt*='Illustration générée'], [aria-label*='Illustration générée'], [title*='Illustration générée']")).toHaveCount(0);
  await expect(epoqueQuestion).toHaveText("Vallée du Nil");
  await expect(epoqueQuestion.locator("sup")).toHaveCount(0);
  await expect(page.locator("img[fetchpriority='high']")).toHaveAttribute("alt", /Illustration de « Le fleuve qui fit un État »/);
  await imageAussiLargeQueLeTitre(page);
  const epoqueAvantPourquoi = await page.evaluate(() => {
    const haut = (selecteur: string) => document.querySelector(selecteur)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
    return haut("article h1") < haut("article p[data-epoque]") && haut("article p[data-epoque]") < haut(".texte-long");
  });
  expect(epoqueAvantPourquoi).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Les sept jours" })).toBeVisible();
  await expect(page.getByRole("link", { name: /vers 3000 av\. J\.-C\./ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ier siècle apr\. J\.-C\./ })).toBeVisible();
  await expect(page.getByText("repère usuel").first()).toBeVisible();
  await expect(page.getByText("Dimanche")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Le Country Study écrit que");
  await expect(page.locator("a[href^='/jour/']").first()).toBeVisible();
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/question-${nom}.png`, fullPage: true });

  await page.locator("a[href^='/jour/']").first().click();
  await expect(page.getByRole("heading", { name: "Comprendre" })).toBeVisible();
  const sommaire = page.getByRole("navigation", { name: "Sommaire" });
  await expect(sommaire.getByRole("link", { name: "Récit" })).toBeVisible();
  await expect(sommaire.getByRole("link", { name: "Quand" })).toBeVisible();
  await expect(sommaire.getByRole("link", { name: "Sources" })).toBeVisible();
  await sommaire.getByRole("link", { name: "Sources" }).click();
  await expect(page.locator("#sources")).toBeInViewport();
  const quand = page.getByRole("region", { name: "Quand" });
  await expect(quand.locator("[aria-current='step']")).toContainText("Jour 1");
  await expect(quand.locator("[aria-current='step']")).toContainText("vers 3000 av. J.-C.");
  await expect(quand.locator("[aria-current='step']")).toContainText("repère usuel");
  const numeros = await quand.innerText().then((texte) => [...texte.matchAll(/Jour\s+(\d+)/g)].map((correspondance) => Number(correspondance[1])));
  expect([...new Set(numeros)].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  await expect(page.getByRole("heading", { name: "Quand" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Où" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pourquoi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Qui" })).toBeVisible();
  const ou = page.getByRole("region", { name: "Où" });
  const pourquoi = page.getByRole("region", { name: "Pourquoi" });
  const qui = page.getByRole("region", { name: "Qui" });
  if (page.viewportSize()?.width === 390) {
    const paddingGauche = await page.evaluate(() => {
      const gauche = (id: string) => getComputedStyle(document.getElementById(id)!).paddingLeft;
      return { ou: gauche("ou"), quand: gauche("quand") };
    });
    expect(paddingGauche.ou).toBe(paddingGauche.quand);
  }
  await expect(ou.getByText("Ouvrir", { exact: true })).toHaveCount(0);
  await expect(pourquoi.getByText("Ouvrir", { exact: true })).toHaveCount(0);
  await expect(qui.getByText("Ouvrir", { exact: true })).toHaveCount(0);
  await expect(pourquoi.getByText("permet", { exact: true }).first()).toBeVisible();
  await expect(pourquoi.getByText("conditionne", { exact: true })).toHaveCount(0);
  await page.locator("details summary").first().click();
  await expect(page.locator("details[open]").first()).toBeVisible();
  await expect(page.locator("#sources")).toBeVisible();
  const recit = page.locator(".texte-long", { hasText: "Six mille prisonniers" });
  const sources = page.locator("#sources");
  await expect(recit).not.toContainText("Attribution :");
  const recitTexte = await recit.innerText();
  expect(recitTexte).not.toMatch(/^Sources$/m);
  await expect(page.getByRole("heading", { name: "Sources" })).toHaveCount(1);
  await expect(sources).toContainText("Attribution :");
  await expect(sources.getByText("Attribution :")).toHaveCSS("font-style", "normal");
  const passages = sources.locator("details", { has: page.locator("summary", { hasText: "Passages" }) });
  await expect(passages).toBeVisible();
  await expect(passages).not.toHaveAttribute("open", "");
  const ordre = await page.evaluate(() => {
    const haut = (selecteur: string) => {
      const element = document.querySelector(selecteur);
      return element ? element.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
    };
    return haut(".texte-long") < haut("#comprendre-titre") && haut("#comprendre-titre") < haut("#sources");
  });
  expect(ordre).toBe(true);
  for (const nomLien of ["La question", /Jour suivant/]) {
    const boite = await page.getByRole("link", { name: nomLien }).boundingBox();
    expect(boite?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/element-${nom}.png`, fullPage: true });
});

test("question des steppes : région seule, image large, sans défilement", async ({ page }) => {
  await page.goto("/question/a435ff74-6ea7-4d86-89bd-e3a6e1514363");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Eurasie");
  const epoque = page.locator("[data-epoque]");
  await expect(epoque).toHaveText("Steppes d'Eurasie");
  await expect(epoque.locator("sup")).toHaveCount(0);
  await expect(page.getByText("Illustration générée")).toHaveCount(0);
  await expect(page.locator("[alt*='Illustration générée'], [aria-label*='Illustration générée'], [title*='Illustration générée']")).toHaveCount(0);
  await expect(page.locator("img[fetchpriority='high']")).toHaveAttribute("alt", /Illustration de «/);
  await imageAussiLargeQueLeTitre(page);
  await sansDebordement(page);
});
