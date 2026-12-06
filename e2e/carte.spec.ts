import { expect, test } from "@playwright/test";

async function ouvrirElement(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Lire la question" }).first().click();
  const avecAnnee = page.getByRole("link", { name: /1960/ });
  if ((await avecAnnee.count()) > 0) {
    await avecAnnee.first().click();
    return true;
  }
  await page.locator("a[href^='/jour/']").first().click();
  return false;
}

async function carteDessinee(page: import("@playwright/test").Page) {
  await page.waitForFunction(() => {
    const conteneur = document.querySelector(".leaflet-container");
    if (!conteneur) return false;
    const chemin = conteneur.querySelector(".leaflet-overlay-pane path, .leaflet-overlay-pane svg path");
    if (chemin) return true;
    const toiles = conteneur.querySelectorAll<HTMLCanvasElement>(
      ".leaflet-overlay-pane canvas, .leaflet-hydro-pane canvas",
    );
    for (const toile of toiles) {
      const contexte = toile.getContext("2d");
      if (!contexte || toile.width === 0 || toile.height === 0) continue;
      const pixels = contexte.getImageData(0, 0, toile.width, toile.height).data;
      for (let i = 3; i < pixels.length; i += 64) {
        if (pixels[i] > 10) return true;
      }
    }
    return false;
  });
}

async function sansDebordement(page: import("@playwright/test").Page) {
  const debord = await page.evaluate(() => {
    const racine = document.documentElement;
    const conteneur = document.querySelector(".leaflet-container");
    const cadre = conteneur?.parentElement;
    const tuileHorsCadre =
      conteneur && cadre
        ? conteneur.getBoundingClientRect().right - cadre.getBoundingClientRect().right > 2 ||
          conteneur.getBoundingClientRect().left < cadre.getBoundingClientRect().left - 2
        : false;
    return racine.scrollWidth > racine.clientWidth + 2 || tuileHorsCadre;
  });
  expect(debord).toBe(false);
}

test("la carte de −196 dessine des frontières sans déborder", async ({ page }) => {
  await page.goto("/carte?annee=-196");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByText("196 av. J.-C.")).toBeVisible();
  await carteDessinee(page);
  await sansDebordement(page);
});

test("captures des écrans demandés", async ({ page }, info) => {
  test.skip(info.project.name !== "bureau", "une seule série de captures");
  const dossier = "/opt/cursor/artifacts";
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: `${dossier}/accueil.png`, fullPage: true });
  await ouvrirElement(page);
  await expect(page.locator("#sources")).toBeVisible();
  await carteDessinee(page);
  await page.screenshot({ path: `${dossier}/jour-7.png`, fullPage: true });
  await page.goto("/carte?annee=1900");
  await expect(page.getByText("1900")).toBeVisible();
  await carteDessinee(page);
  await page.screenshot({ path: `${dossier}/carte-1900.png`, fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/carte?annee=1900");
  await carteDessinee(page);
  await sansDebordement(page);
  await page.screenshot({ path: `${dossier}/carte-1900-mobile.png`, fullPage: false });
});

test("un élément affiche son texte, ses sources et sa carte", async ({ page }) => {
  const annee1960 = await ouvrirElement(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#sources")).toBeVisible();
  if (annee1960) await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("1960");
  await carteDessinee(page);
  await sansDebordement(page);
});
