import { expect, test, type Page } from "@playwright/test";

const DOSSIER = "/opt/cursor/artifacts";

/** Dernier jour publié, suivi depuis l'accueil jusqu'à la question, sans identifiant figé. */
async function ouvrirDernierJour(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Lire la question" }).first().click();
  await expect(page).toHaveURL(/\/question\//);
  const article = page.locator("article").filter({ has: page.getByRole("link", { name: "Toutes les questions" }) });
  const liens = article.locator("a[href^='/jour/']");
  await expect(liens).toHaveCount(7);
  await liens.nth(6).click();
  await expect(page).toHaveURL(/\/jour\/[0-9a-f-]{36}/);
}

async function carteDessinee(page: Page) {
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

async function cadreJourVisible(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (document.querySelector("[data-carte-jour] .leaflet-container") as HTMLElement | null)?.dataset.zoom ?? "",
      ),
    )
    .not.toBe("");
  const mesure = await page.evaluate(() => {
    const conteneur = document.querySelector("[data-carte-jour] .leaflet-container") as HTMLElement | null;
    const toile = document.querySelector("[data-carte-jour] .leaflet-cadre-pane canvas") as HTMLCanvasElement | null;
    const trace = document.querySelector("[data-carte-jour] .leaflet-cadre-pane path, [data-carte-jour] .leaflet-cadre-pane rect");
    let encre = 0;
    if (toile) {
      const contexte = toile.getContext("2d");
      if (contexte && toile.width > 0 && toile.height > 0) {
        const pixels = contexte.getImageData(0, 0, toile.width, toile.height).data;
        for (let i = 3; i < pixels.length; i += 16) {
          if (pixels[i] > 10) encre += 1;
        }
      }
    }
    const zone = trace?.getBoundingClientRect();
    return {
      zoom: Number(conteneur?.dataset.zoom ?? "NaN"),
      centre: conteneur?.dataset.centre ?? "",
      encre,
      trace: zone ? zone.width * zone.height : 0,
    };
  });
  expect(mesure.zoom).toBeLessThanOrEqual(6);
  expect(mesure.zoom).toBeGreaterThanOrEqual(4);
  const [lat, lng] = mesure.centre.split(",").map(Number);
  expect(lat).toBeGreaterThan(20);
  expect(lat).toBeLessThan(33);
  expect(lng).toBeGreaterThan(28);
  expect(lng).toBeLessThan(36);
  expect(mesure.encre + mesure.trace).toBeGreaterThan(8);
}

async function sansDebordement(page: Page) {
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

test("un clic sur une zone ouvre une fiche entière", async ({ page }, info) => {
  await page.goto("/carte?annee=1900");
  await carteDessinee(page);
  await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
  const carte = page.locator(".leaflet-container");
  const boite = await carte.boundingBox();
  expect(boite).toBeTruthy();
  const fiche = page.locator("[data-fiche]");
  const essais = [
    [0.55, 0.48],
    [0.42, 0.55],
    [0.68, 0.42],
    [0.5, 0.62],
  ];
  for (const [x, y] of essais) {
    await carte.click({ position: { x: boite!.width * x, y: boite!.height * y } });
    if (await fiche.isVisible()) break;
  }
  await expect(fiche).toBeVisible();
  const titre = fiche.getByRole("heading");
  await expect(titre).toBeVisible();
  expect((await titre.innerText()).trim().length).toBeGreaterThan(0);
  await expect(fiche).not.toContainText("Précision");
  await expect(fiche).not.toContainText("non renseign");
  const ligne = fiche.locator("[data-fiche-ligne]");
  await expect(ligne).toContainText("·");
  await expect(ligne).toContainText("CC BY 4.0");
  await expect(ligne).not.toContainText("sha256");
  await expect(fiche.getByRole("link", { name: "Wikipédia" })).toBeVisible();
  await expect(fiche.getByRole("link", { name: "Cliopatria" })).toBeVisible();
  const details = fiche.locator("details");
  await expect(details).toBeVisible();
  await expect(details).not.toHaveAttribute("open");
  await expect(fiche.getByText("Détails techniques")).toBeVisible();
  const rogne = await titre.evaluate((element) => {
    const zone = element.getBoundingClientRect();
    const cadre = element.closest("[data-fiche]")?.parentElement?.getBoundingClientRect();
    if (!cadre) return true;
    return zone.top < cadre.top - 0.5 || zone.left < cadre.left - 0.5 || element.scrollHeight > element.clientHeight + 1;
  });
  expect(rogne).toBe(false);
  await page.screenshot({ path: `/opt/cursor/artifacts/fiche-1900-${info.project.name}.png`, fullPage: false });
});

test("la carte de −196 dessine des frontières sans déborder", async ({ page }) => {
  await page.goto("/carte?annee=-196");
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("196 av. J.-C.");
  await carteDessinee(page);
  await sansDebordement(page);
});

test("le bandeau nomme l'État ou l'empire qui contient l'Égypte", async ({ page }) => {
  const bandeau = page.locator("[data-carte] > p[role='status']");
  await page.goto("/carte?annee=-196");
  await expect(bandeau).toContainText("Royaume lagide");
  await expect(bandeau).toContainText("Ptolemaic Kingdom");
  await page.goto("/carte?annee=1900");
  await expect(bandeau).toContainText("Afrique britannique");
  await expect(bandeau).toContainText("British Africa");
  await page.goto("/carte?annee=1920");
  await expect(bandeau).toContainText("Afrique britannique");
  await expect(bandeau).toContainText("British Africa");
});

test("1920 affiche ses frontières", async ({ page }) => {
  await page.goto("/carte?annee=1920");
  await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("1920");
  await carteDessinee(page);
  await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
  await expect(page.getByText("Couche indisponible pour cette date.")).toHaveCount(0);
  await sansDebordement(page);
});

test("une année absente se rabat sur la date publiée la plus proche", async ({ page }) => {
  await page.goto("/carte?annee=-1196");
  await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("1000 av. J.-C.");
  await expect(page.locator("[data-annee-proche]")).toHaveText(
    "Frontières de 1000 av. J.-C., la plus proche disponible.",
  );
  await expect(page.getByText("Couche indisponible pour cette date.")).toHaveCount(0);
  await carteDessinee(page);
});

async function fondEtFrontieres(page: Page) {
  const carte = page.locator("[data-carte-jour]");
  await carte.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () => {
      const cadre = document.querySelector("[data-carte-jour]");
      const conteneur = cadre?.querySelector(".leaflet-container");
      if (!cadre || !conteneur) return false;
      const zone = conteneur.getBoundingClientRect();
      if (zone.width < 40 || zone.height < 40) return false;
      const tuilePeinte = [...cadre.querySelectorAll<HTMLImageElement>("img.leaflet-tile")].some((tuile) => {
        if (!tuile.complete || tuile.naturalWidth === 0) return false;
        const rect = tuile.getBoundingClientRect();
        return rect.width > 2 && rect.bottom > zone.top && rect.top < zone.bottom && rect.right > zone.left && rect.left < zone.right;
      });
      if (!tuilePeinte) return false;
      const toiles = cadre.querySelectorAll<HTMLCanvasElement>(".leaflet-overlay-pane canvas");
      for (const toile of toiles) {
        const contexte = toile.getContext("2d");
        if (!contexte || toile.width === 0 || toile.height === 0) continue;
        const pixels = contexte.getImageData(0, 0, toile.width, toile.height).data;
        for (let i = 3; i < pixels.length; i += 32) {
          if (pixels[i] > 10) return true;
        }
      }
      return cadre.querySelector(".leaflet-overlay-pane path, .leaflet-overlay-pane svg path") != null;
    },
    undefined,
    { timeout: 20_000 },
  );
}

test("chaque jour montre l'Égypte et sa légende sans quitter l'écran", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await page.getByRole("link", { name: "Lire la question" }).first().click();
  const liens = page.locator("a[href^='/jour/']");
  await expect(liens.first()).toBeVisible();
  const hrefs = [
    ...new Set(
      await liens.evaluateAll((elements) =>
        elements
          .map((element) => (element as HTMLAnchorElement).getAttribute("href"))
          .filter((href): href is string => Boolean(href)),
      ),
    ),
  ];
  expect(hrefs.length).toBeGreaterThanOrEqual(7);
  for (const href of hrefs) {
    await page.goto(href);
    await page.getByRole("heading", { name: "Où", exact: true }).evaluate((element) => {
      element.scrollIntoView({ block: "start" });
    });
    await fondEtFrontieres(page);
    await carteDessinee(page);
    await cadreJourVisible(page);
    const vue = await page.evaluate(() => {
      const cadre = document.querySelector("[data-carte-jour]");
      const carte = cadre?.querySelector(".leaflet-container");
      const attribution = cadre?.querySelector("[data-attribution]");
      if (!cadre || !carte || !attribution) return null;
      const tuile = carte.querySelector(".leaflet-tile")?.getAttribute("src") ?? "";
      const niveau = Number(tuile.split("/tile/")[1]?.split("/")[0]);
      const zone = carte.getBoundingClientRect();
      const legende = attribution.getBoundingClientRect();
      const cadreZone = cadre.getBoundingClientRect();
      return {
        niveau,
        centreY: zone.top + zone.height / 2,
        hautLegende: legende.top,
        basLegende: legende.bottom,
        hautCarte: zone.top,
        basCadre: cadreZone.bottom,
        fenetre: window.innerHeight,
      };
    });
    expect(vue).toBeTruthy();
    expect(vue!.niveau).toBeGreaterThanOrEqual(4);
    expect(vue!.niveau).toBeLessThanOrEqual(6);
    expect(vue!.centreY).toBeGreaterThan(0);
    expect(vue!.centreY).toBeLessThan(vue!.fenetre);
    expect(vue!.hautLegende).toBeGreaterThanOrEqual(vue!.hautCarte);
    expect(vue!.basLegende).toBeLessThanOrEqual(vue!.basCadre + 1);
    expect(vue!.basLegende).toBeLessThanOrEqual(vue!.fenetre + 1);
    await expect(page.getByText("Couche indisponible pour cette date.")).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const conteneur = document.querySelector("[data-carte-jour] .leaflet-container") as HTMLElement | null;
          if (!conteneur?.dataset.centre) return 0;
          const zoom = Number(conteneur.dataset.zoom);
          const lat = Number(conteneur.dataset.centre.split(",")[0]);
          const echelle = 256 * 2 ** zoom;
          const sinus = Math.sin((lat * Math.PI) / 180);
          const yCentre = (0.5 - Math.log((1 + sinus) / (1 - sinus)) / (4 * Math.PI)) * echelle;
          const yNord = yCentre - conteneur.clientHeight / 2;
          const nord = (180 / Math.PI) * Math.atan(Math.sinh(Math.PI - (2 * Math.PI * yNord) / echelle));
          const lng = Number(conteneur.dataset.centre.split(",")[1]);
          const est = lng + (conteneur.clientWidth / echelle) * 180;
          const ouest = lng - (conteneur.clientWidth / echelle) * 180;
          return nord > 31.8 && nord < 34.5 && lng > 30 && lng < 33 && est < 42 && ouest > 20 ? nord : 0;
        }),
      )
      .toBeGreaterThan(31.3);
  }
});

test("les sept jours gardent le Nil dans les limites après 6 s", async ({ page }, info) => {
  test.setTimeout(180_000);
  await page.setViewportSize(info.project.name === "mobile" ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.goto("/");
  const liens = page.locator("article a[href^='/jour/']");
  await expect(liens).toHaveCount(7);
  const hrefs = await liens.evaluateAll((elements) =>
    elements
      .map((element) => (element as HTMLAnchorElement).getAttribute("href"))
      .filter((href): href is string => Boolean(href)),
  );
  for (const href of hrefs) {
    await page.goto(href);
    await page.locator("[data-carte-jour]").scrollIntoViewIfNeeded();
    await page.waitForTimeout(6_000);
    const mesures = await page.evaluate(() => {
      const conteneur = document.querySelector("[data-carte-jour] .leaflet-container") as
        | (HTMLElement & {
            carteKairos?: {
              getBounds: () => {
                getNorth: () => number;
                getSouth: () => number;
                getEast: () => number;
                getWest: () => number;
                contains: (latlng: [number, number]) => boolean;
              };
            };
          })
        | null;
      const carte = conteneur?.carteKairos;
      if (!carte) return null;
      const limites = carte.getBounds();
      const zone = conteneur.getBoundingClientRect();
      let gauche = zone.right;
      let droite = zone.left;
      for (const tuile of conteneur.querySelectorAll<HTMLElement>(".leaflet-tile-pane, .leaflet-tile")) {
        const rect = tuile.getBoundingClientRect();
        if (rect.width < 2) continue;
        const debut = Math.max(rect.left, zone.left);
        const fin = Math.min(rect.right, zone.right);
        if (fin <= debut) continue;
        gauche = Math.min(gauche, debut);
        droite = Math.max(droite, fin);
      }
      return {
        nord: limites.getNorth(),
        sud: limites.getSouth(),
        largeur: limites.getEast() - limites.getWest(),
        contient: limites.contains([30, 31.25]),
        couverture: zone.width > 0 ? (droite - gauche) / zone.width : 0,
      };
    });
    expect(mesures, href).toBeTruthy();
    expect(mesures!.nord).toBeGreaterThanOrEqual(31.8);
    expect(mesures!.sud).toBeLessThanOrEqual(24);
    expect(mesures!.largeur).toBeLessThanOrEqual(10);
    expect(mesures!.contient).toBe(true);
    expect(mesures!.couverture).toBeGreaterThanOrEqual(0.95);
  }
});

test("le curseur reste utilisable pendant le chargement des frontières", async ({ page }) => {
  await page.goto("/carte?annee=1900");
  const annee = page.locator("[data-selecteur] [aria-live='polite']");
  await expect(annee).toHaveText("1900");
  const precedente = page.getByRole("button", { name: "Précédente" });
  await expect(precedente).toBeEnabled();
  await precedente.click();
  await expect(annee).not.toHaveText("1900");
  await expect(page.locator("[data-selecteur]")).not.toContainText("apr. J.-C.");
});

test("les années positives s'affichent sans apr. J.-C.", async ({ page }) => {
  await page.goto("/carte?annee=50");
  await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("50");
  await page.goto("/carte?annee=121");
  await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("121");
  await expect(page.locator("body")).not.toContainText("apr. J.-C.");
});

test("le jour 7 affiche son texte, ses sources et sa carte", async ({ page }) => {
  await ouvrirDernierJour(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("body")).not.toContainText("Élément du jour");
  await expect(page.locator("body")).not.toContainText("Sommet · publié");
  await expect(page.locator("#sources")).toBeVisible();
  const sources = await page.locator("#sources").innerText();
  expect(sources).toContain("Domaine public");
  expect(sources).not.toContain("domaine_public");
  expect(sources).not.toContain("Licence :");
  await expect(page.getByRole("link", { name: "Fiche UNESCO" })).toBeVisible();
  await page.locator("#sources summary", { hasText: "Passages" }).click();
  await expect(page.locator("#sources")).toContainText("Egypt: A Country Study");
  await expect(page.locator("#sources")).not.toContainText("Le Country Study écrit que");
  await expect(page.locator("#sources")).toContainText("Bibliothèque du Congrès");
  await expect(page.locator("[data-carte-jour] [data-selecteur]")).toHaveCount(0);
  await carteDessinee(page);
  await cadreJourVisible(page);
  const chargementHorsCarte = await page.evaluate(() =>
    [...document.querySelectorAll("p")].some(
      (paragraphe) =>
        paragraphe.textContent?.includes("Chargement de la carte") &&
        !paragraphe.closest("[data-carte], [data-carte-jour]"),
    ),
  );
  expect(chargementHorsCarte).toBe(false);
  await sansDebordement(page);
  const espaceSousLaCarte = await page.evaluate(() => {
    const cadre = document.querySelector("[data-carte-jour]");
    const tuile = cadre?.querySelector(".leaflet-container");
    const attribution = cadre?.querySelector("[data-attribution]");
    if (!cadre || !tuile) return 9999;
    const suite = attribution ? attribution.getBoundingClientRect().top : cadre.getBoundingClientRect().bottom;
    return Math.round(suite - tuile.getBoundingClientRect().bottom);
  });
  expect(espaceSousLaCarte).toBeLessThan(24);
});

test("l'accueil n'affiche pas le titre en double ni la mention de publication", async ({ page }) => {
  await page.goto("/");
  const titre = page.getByRole("heading", { level: 1 });
  await expect(titre).toHaveCount(1);
  const texte = (await titre.innerText()).trim();
  expect(texte.length).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: texte, exact: true })).toHaveCount(1);
  await expect(page.locator("body")).not.toContainText("Sommet · publié");
  await expect(page.locator("body")).not.toContainText("Élément du jour");
  await sansDebordement(page);
});

function centreEmprise(coordinates: unknown): { lat: number; lng: number } {
  let ouest = Infinity;
  let est = -Infinity;
  let sud = Infinity;
  let nord = -Infinity;
  const empiler = (valeur: unknown) => {
    if (!Array.isArray(valeur)) return;
    if (valeur.length >= 2 && typeof valeur[0] === "number" && typeof valeur[1] === "number") {
      ouest = Math.min(ouest, valeur[0]);
      est = Math.max(est, valeur[0]);
      sud = Math.min(sud, valeur[1]);
      nord = Math.max(nord, valeur[1]);
      return;
    }
    for (const morceau of valeur) empiler(morceau);
  };
  empiler(coordinates);
  return { lat: (sud + nord) / 2, lng: (ouest + est) / 2 };
}

async function ouvrirRoyaumeDeNumidie(page: Page) {
  const reponse = await page.request.get("/api/couche/-196?v=4");
  expect(reponse.ok()).toBeTruthy();
  const couche = (await reponse.json()) as {
    features: { properties?: { nom_normalise?: string | null }; geometry?: { coordinates?: unknown } }[];
  };
  const feature = couche.features.find((entree) => entree.properties?.nom_normalise === "Royaume de Numidie");
  expect(feature?.geometry?.coordinates).toBeTruthy();
  const centre = centreEmprise(feature?.geometry?.coordinates);
  await page.goto(`/carte?annee=-196&lat=${centre.lat}&lng=${centre.lng}&zoom=6`);
  await carteDessinee(page);
  await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
  const carte = page.locator(".leaflet-container");
  const boite = await carte.boundingBox();
  expect(boite).toBeTruthy();
  const fiche = page.locator("[data-fiche]");
  for (const y of [0.5, 0.42, 0.58, 0.35, 0.66]) {
    for (const x of [0.5, 0.42, 0.58, 0.34, 0.66]) {
      await carte.click({ position: { x: boite!.width * x, y: boite!.height * y } });
      const titreFiche = fiche.getByRole("heading");
      if ((await titreFiche.isVisible()) && (await titreFiche.innerText()).trim() === "Royaume de Numidie") return;
    }
  }
  await expect(fiche.getByRole("heading")).toHaveText("Royaume de Numidie");
}

async function ouvrirZoneNommee(page: Page, url: string, titre: string) {
  await page.goto(url);
  await carteDessinee(page);
  await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
  const carte = page.locator(".leaflet-container");
  const boite = await carte.boundingBox();
  expect(boite).toBeTruthy();
  const fiche = page.locator("[data-fiche]");
  for (const y of [0.5, 0.42, 0.58, 0.35, 0.66]) {
    for (const x of [0.5, 0.42, 0.58, 0.34, 0.66]) {
      await carte.click({ position: { x: boite!.width * x, y: boite!.height * y } });
      const titreFiche = fiche.getByRole("heading");
      if ((await titreFiche.isVisible()) && (await titreFiche.innerText()).trim() === titre) return;
    }
  }
  await expect(fiche.getByRole("heading")).toHaveText(titre);
}

test("captures bureau et mobile", async ({ page }, info) => {
  test.setTimeout(180_000);
  test.skip(info.project.name !== "bureau", "une seule série de captures");
  const vues = [
    { nom: "bureau", largeur: 1920, hauteur: 1080, suffixe: "" },
    { nom: "mobile", largeur: 390, hauteur: 844, suffixe: "-mobile" },
  ] as const;
  for (const vue of vues) {
    await page.setViewportSize({ width: vue.largeur, height: vue.hauteur });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await sansDebordement(page);
    await page.screenshot({ path: `${DOSSIER}/accueil${vue.suffixe}.png`, fullPage: true });
    await ouvrirDernierJour(page);
    await expect(page.locator("#sources")).toBeVisible();
    await carteDessinee(page);
    await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
    await sansDebordement(page);
    await cadreJourVisible(page);
    await page.locator("[data-carte-jour]").screenshot({ path: `${DOSSIER}/carte-jour-7${vue.suffixe}.png` });
    await page.screenshot({ path: `${DOSSIER}/jour-7${vue.suffixe}.png`, fullPage: true });
    await page.goto("/carte?annee=1900");
    await expect(page.locator("[data-selecteur] [aria-live='polite']")).toHaveText("1900");
    const bandeau = page.locator("[data-carte] > p[role='status']");
    await expect(bandeau).toContainText(
      "Ici, l'Égypte fait partie de : Afrique britannique (dans la source : British Africa).",
    );
    await expect(bandeau).not.toContainText("«");
    await expect(bandeau).not.toContainText("intégrée à nom dans la source");
    await expect(bandeau).not.toContainText("non distinguée");
    await carteDessinee(page);
    await expect(page.getByText("Chargement des frontières")).toHaveCount(0);
    await sansDebordement(page);
    await page.screenshot({ path: `${DOSSIER}/carte-1900${vue.suffixe}.png`, fullPage: false });
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  await ouvrirZoneNommee(page, "/carte?annee=-2560", "Période thinite");
  await expect(page.locator("[data-fiche]")).toContainText("nom dans la source : Early Dynastic Period of Egypt");
  await page.screenshot({ path: `${DOSSIER}/carte-2560.png`, fullPage: false });
  await ouvrirZoneNommee(page, "/carte?annee=-2400", "Ancien Empire");
  await expect(page.locator("[data-fiche]")).toContainText("nom dans la source : Old Kingdom of Egypt");
  await page.screenshot({ path: `${DOSSIER}/carte-2400-ancien-empire.png`, fullPage: false });
  await ouvrirRoyaumeDeNumidie(page);
  await expect(page.locator("[data-fiche]")).toContainText("nom dans la source : Kingdom of Numidia");
  await expect(page.locator("[data-fiche]").getByRole("heading")).not.toContainText("Jugurtha");
  await page.screenshot({ path: `${DOSSIER}/carte-196-numidie.png`, fullPage: false });
  await page.goto("/carte?annee=1920");
  await carteDessinee(page);
  await expect(page.getByText("Couche indisponible pour cette date.")).toHaveCount(0);
  await page.screenshot({ path: `${DOSSIER}/carte-1920.png`, fullPage: false });
  await page.goto("/carte?annee=-1196");
  await expect(page.locator("[data-annee-proche]")).toBeVisible();
  await carteDessinee(page);
  await page.screenshot({ path: `${DOSSIER}/carte-1196-proche.png`, fullPage: false });
});

test("−196 nomme le Royaume de Numidie", async ({ page }) => {
  await ouvrirRoyaumeDeNumidie(page);
  await expect(page.locator("[data-fiche]")).toContainText("Kingdom of Numidia");
  await expect(page.locator("[data-fiche]").getByRole("heading")).not.toContainText("Jugurtha");
});
