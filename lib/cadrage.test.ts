import assert from "node:assert/strict";
import test from "node:test";
import { empriseTropLarge, lireCadreExplicite, normaliserEmprise, positionIndisponible, resoudreCadrage } from "./cadrage.ts";

const SAISON = [20, 15, 40, 37] as const;

test("sans cadre explicite, l'année est gardée et l'emprise redevient celle de la saison", () => {
  const cadrage = resoudreCadrage({
    annee: -450,
    bbox: [-20, -10, 80, 55],
    cadreExplicite: false,
    empriseSaison: SAISON,
  });
  assert.equal(cadrage.annee, -450);
  assert.deepEqual(cadrage.bbox, [20, 15, 40, 37]);
  assert.equal(cadrage.repriseSaison, true);
});

test("un cadre explicite et resserré est conservé", () => {
  const cadrage = resoudreCadrage({
    annee: -3000,
    bbox: [25, 18, 36, 32],
    cadreExplicite: true,
    empriseSaison: SAISON,
  });
  assert.equal(cadrage.annee, -3000);
  assert.deepEqual(cadrage.bbox, [25, 18, 36, 32]);
  assert.equal(cadrage.repriseSaison, false);
});

test("un cadre explicite est conservé, même large ; sans drapeau, le trop grand revient à la saison", () => {
  assert.equal(empriseTropLarge([0, 0, 61, 10]), true);
  assert.equal(empriseTropLarge([0, 0, 20, 41]), true);
  assert.equal(empriseTropLarge([0, 0, 60, 40]), false);
  const explicite = resoudreCadrage({
    annee: 1960,
    bbox: [31, 22, 33, 25],
    cadreExplicite: true,
    empriseSaison: SAISON,
  });
  assert.deepEqual(explicite.bbox, [31, 22, 33, 25]);
  assert.equal(explicite.repriseSaison, false);
  const calculee = resoudreCadrage({
    annee: -196,
    bbox: [29, 24, 32, 27],
    cadreExplicite: false,
    empriseSaison: SAISON,
  });
  assert.deepEqual(calculee.bbox, [29, 24, 32, 27]);
  assert.equal(calculee.repriseSaison, false);
});

test("un cadre qui franchit l'antiméridien ajoute 360 à est", () => {
  assert.deepEqual(normaliserEmprise(170, 10, -170, 30), [170, 10, 190, 30]);
  assert.equal(empriseTropLarge(normaliserEmprise(170, 10, -170, 30) ?? [0, 0, 0, 0]), false);
  const cadrage = resoudreCadrage({
    annee: 1960,
    bbox: normaliserEmprise(170, 10, -170, 30),
    cadreExplicite: true,
    empriseSaison: SAISON,
  });
  assert.equal(cadrage.annee, 1960);
  assert.deepEqual(cadrage.bbox, [170, 10, 190, 30]);
  assert.equal(cadrage.repriseSaison, false);
});

test("un 401 ou un 403 sur la position n'est pas une erreur de page", () => {
  assert.equal(positionIndisponible(401), true);
  assert.equal(positionIndisponible(403), true);
  assert.equal(positionIndisponible(404), false);
  assert.equal(positionIndisponible(200), false);
});

test("la colonne cadre_explicite absente vaut faux", () => {
  assert.equal(lireCadreExplicite(undefined, false), false);
  assert.equal(lireCadreExplicite(true, true), true);
  assert.equal(lireCadreExplicite("true", true), true);
  assert.equal(lireCadreExplicite(false, true), false);
});
