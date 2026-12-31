import assert from "node:assert/strict";
import test from "node:test";
import {
  PX_PAR_SIECLE,
  echelleFriseAccueil,
  graduationsFrise,
  largeurEchelle,
  poserBarresAccueil,
  scrollOuverture,
  scrollRaccourci,
  xDepuisAnnee,
} from "./frise-accueil.ts";

test("l'échelle fixe place un siècle sur la largeur retenue et s'arrête à l'année en cours", () => {
  const echelle = echelleFriseAccueil(
    [
      { debut: -12500, fin: -3000 },
      { debut: 1900, fin: 2026 },
    ],
    2026,
  );
  assert.deepEqual(echelle, { debut: -12500, fin: 2026 });
  assert.equal(xDepuisAnnee(-12400, -12500, PX_PAR_SIECLE) - xDepuisAnnee(-12500, -12500, PX_PAR_SIECLE), 100);
  assert.equal(echelleFriseAccueil([{ debut: 10, fin: 20 }], 2026).fin, 2026);
  const largeur = largeurEchelle(-12500, 2026, PX_PAR_SIECLE);
  const sansMarge = ((2026 - -12500) / 100) * PX_PAR_SIECLE;
  assert.ok(largeur - sansMarge <= 16);
  assert.ok(largeur > sansMarge);
});

test("la graduation s'adapte à l'échelle et ne dépasse jamais 2026", () => {
  const ticks = graduationsFrise(-12500, 2026, 100);
  assert.equal(ticks[0], -12500);
  assert.equal(ticks[ticks.length - 1], 2026);
  assert.ok(ticks.every((annee) => annee <= 2026));
  assert.ok(!ticks.includes(2027));
  assert.ok(ticks[ticks.length - 1]! - ticks[ticks.length - 2]! >= 40);
  const serres = graduationsFrise(1800, 2026, 120);
  assert.ok(serres.every((annee) => annee <= 2026));
});

test("les raccourcis d'époque placent l'année cible dans la vue", () => {
  const debut = -12500;
  const fin = 2026;
  const vue = 1200;
  const xxe = scrollRaccourci("xxe", debut, fin, 100, vue);
  const antiquite = scrollRaccourci("antiquite", debut, fin, 100, vue);
  const prehistoire = scrollRaccourci("prehistoire", debut, fin, 100, vue);
  assert.ok(xxe > antiquite);
  assert.ok(antiquite > prehistoire);
  const xCible = xDepuisAnnee(1950, debut, 100);
  assert.ok(xxe <= xCible && xCible <= xxe + vue);
});

test("l'ouverture vise la fenêtre où le plus de thèmes se croisent", () => {
  const periodes = [
    { debut: -12500, fin: -3000 },
    { debut: 1200, fin: 1400 },
    { debut: 1250, fin: 1500 },
    { debut: 1300, fin: 1450 },
    { debut: 1900, fin: 1950 },
  ];
  const vue = 1100;
  const scroll = scrollOuverture(periodes, -12500, 2026, 100, vue);
  const centre = -12500 + ((scroll + vue / 2 - 8) / 100) * 100;
  assert.ok(centre > 1200 && centre < 1500, `centre d'ouverture hors zone dense: ${centre}`);
});

test("une barre trop courte s'élargit sans chevaucher la suivante sur la même ligne", () => {
  const poses = poserBarresAccueil(
    [
      { debut: 1914, fin: 1918, titre: "Première Guerre mondiale" },
      { debut: 1939, fin: 1945, titre: "Seconde Guerre mondiale" },
    ],
    1900,
    2026,
    100,
  );
  assert.ok(poses[0]!.w >= 96);
  assert.ok(poses[1]!.x >= poses[0]!.x + poses[0]!.w || poses[1]!.ligne !== poses[0]!.ligne);
});
