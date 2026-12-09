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
  assert.equal(pasGraduation(85), 25);
  assert.equal(pasGraduation(248), 50);
  const ticks = graduations(1120, 1205);
  assert.ok(ticks.includes(1120));
  assert.ok(ticks.includes(1205));
  assert.ok(ticks.every((annee) => annee === 1120 || annee === 1205 || annee % 25 === 0));
  assert.deepEqual(placer(732, 1120, 1205, true), { gauche: 0, bord: "avant" });
  assert.deepEqual(placer(1517, 1120, 1205, true), { gauche: 100, bord: "apres" });
  const milieu = placer(1162, 1120, 1205, false);
  assert.ok(milieu.gauche > 40 && milieu.gauche < 60);
  assert.equal(milieu.bord, null);
});

test("les libellés proches changent de ligne", () => {
  assert.deepEqual(rangerLibelles([0, 3, 20, 22]), [0, 1, 0, 1]);
});
