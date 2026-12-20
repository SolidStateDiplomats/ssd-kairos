import assert from "node:assert/strict";
import test from "node:test";
import { graduations, nomVisible, pasGraduation, phraseConnexion, placer, pointDepuis, rangerLibelles } from "./affichage.ts";

test("un uuid ne s'affiche pas", () => {
  assert.equal(nomVisible("9cd6c25c-1111-4222-8333-444455556666"), "");
  assert.equal(nomVisible("Chinghis"), "Chinghis");
  assert.equal(nomVisible("  "), "");
});

test("la phrase de connexion prime, sinon les noms", () => {
  assert.equal(
    phraseConnexion({ phrase: "Chinghis gouverne Les Tartares", source: "9cd6c25c-1111-4222-8333-444455556666" }),
    "Chinghis gouverne Les Tartares",
  );
  assert.equal(
    phraseConnexion({ source: "Ogodai", relation: "succède à", cible: "Chinghis" }),
    "Ogodai succède à Chinghis",
  );
  assert.equal(phraseConnexion({ source: "9cd6c25c-1111-4222-8333-444455556666", cible: "Karakorum", relation: "situé dans" }), "situé dans Karakorum");
});

test("un point GeoJSON met la longitude en premier", () => {
  assert.deepEqual(pointDepuis(22.3372, 31.6255).coordinates, [31.6255, 22.3372]);
  assert.deepEqual(pointDepuis(95, 47).coordinates, [95, 47]);
});

test("l'échelle reste la période du sujet, les hors-période vont au bord", () => {
  assert.equal(pasGraduation(85), 20);
  assert.equal(pasGraduation(248), 50);
  const ticks = graduations(1120, 1205);
  assert.ok(ticks.includes(1120));
  assert.ok(ticks.includes(1205));
  assert.ok(ticks.every((annee) => annee === 1120 || annee === 1205 || annee % 20 === 0));
  assert.deepEqual(placer(732, 1120, 1205, true), { gauche: 0, bord: "avant" });
  assert.deepEqual(placer(1517, 1120, 1205, true), { gauche: 100, bord: "apres" });
  const milieu = placer(1162, 1120, 1205, false);
  assert.ok(milieu.gauche > 40 && milieu.gauche < 60);
  assert.equal(milieu.bord, null);
});

function assertGraduationsEspacees(debut: number, fin: number, largeur: number) {
  const ticks = graduations(debut, fin, largeur);
  assert.ok(ticks.length >= 2);
  assert.ok(ticks.length <= 8);
  assert.equal(ticks[0], debut);
  assert.equal(ticks[ticks.length - 1], fin);
  for (let index = 1; index < ticks.length; index += 1) {
    const ecart = ((ticks[index] - ticks[index - 1]) / (fin - debut)) * 100;
    assert.ok(ecart >= 8, `${debut}–${fin} : ${ticks[index - 1]} et ${ticks[index]} trop proches (${ecart.toFixed(1)} %)`);
  }
}

test("le pas des graduations suit l'amplitude et les libellés restent espacés", () => {
  assert.equal(pasGraduation(20), 5);
  assert.equal(pasGraduation(200), 50);
  assert.equal(pasGraduation(1593 - -3500), 1000);
  assert.equal(pasGraduation(2026 - -3500), 1000);
  for (const largeur of [360, 720]) {
    assertGraduationsEspacees(1120, 1140, largeur);
    assertGraduationsEspacees(1200, 1400, largeur);
    assertGraduationsEspacees(-3500, 1593, largeur);
    assertGraduationsEspacees(-3500, 2026, largeur);
  }
  const longues = graduations(-3500, 1593, 720);
  assert.ok(longues.includes(0) || longues.some((annee) => Math.abs(annee) <= 1000));
  assert.ok(longues.every((annee, index) => index === 0 || annee - longues[index - 1] >= 500));
});

test("les libellés proches changent de ligne", () => {
  assert.deepEqual(rangerLibelles([0, 3, 20, 22]), [0, 1, 0, 1]);
});
