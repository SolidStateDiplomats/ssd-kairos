import assert from "node:assert/strict";
import test from "node:test";
import {
  anneeDepuisPosition,
  anneeLectureEtape,
  densiteEvenements,
  etapePourAnnee,
  periodeThemeWhen,
  positionWhen,
  rangsReperes,
} from "./frise-when.ts";

test("la frise When couvre la période du thème et place une année", () => {
  const periode = periodeThemeWhen(-2600, -221, [{ debut: -1600, fin: -1046 }]);
  assert.deepEqual(periode, { debut: -2600, fin: -221 });
  assert.equal(positionWhen(-2600, periode!), 0);
  assert.equal(positionWhen(-221, periode!), 1);
  assert.equal(anneeDepuisPosition(0, periode!), -2600);
  assert.equal(anneeDepuisPosition(1, periode!), -221);
});

test("la densité compte les événements du thème dans chaque case", () => {
  const bins = densiteEvenements([-2500, -2490, 100], { debut: -2600, fin: -221 }, 4);
  assert.equal(bins.reduce((total, n) => total + n, 0), 2);
  assert.ok(bins[0]! >= 1);
});

test("un clic sur la frise choisit le sujet dont la période contient l'année", () => {
  const reperes = [
    { etape: 1, titre: "Indus", debut: -2600, fin: -1900 },
    { etape: 2, titre: "Shang", debut: -1600, fin: -1046 },
  ];
  assert.equal(etapePourAnnee(-2000, reperes), 1);
  assert.equal(etapePourAnnee(-1200, reperes), 2);
  assert.equal(etapePourAnnee(-1800, reperes), 1);
  assert.equal(anneeLectureEtape(-1600, -1046, 0), -1600);
  assert.equal(anneeLectureEtape(-1600, -1046, 1), -1046);
  assert.equal(anneeLectureEtape(-1600, -1046, 0.5), -1323);
});

test("deux sujets trop proches montent sur des rangs distincts", () => {
  assert.deepEqual(rangsReperes([0, 0.01, 0.5], 400, 22), [0, 1, 0]);
  assert.deepEqual(rangsReperes([0.2, 0.8], 400, 22), [0, 0]);
});
