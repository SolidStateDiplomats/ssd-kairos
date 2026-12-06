import assert from "node:assert/strict";
import test from "node:test";
import { analyserMiseEnAvant, lireParametresCarte } from "./parametres-carte.ts";

test("l'URL lit l'année, l'emprise et une mise en avant vide par défaut", () => {
  const params = new URLSearchParams("annee=-196&bbox=20,15,40,37");
  const lus = lireParametresCarte(params);
  assert.equal(lus.annee, -196);
  assert.deepEqual(lus.bbox, [20, 15, 40, 37]);
  assert.deepEqual(lus.lieux, []);
  assert.deepEqual(analyserMiseEnAvant(null), { entites: [], lieux: [] });
});

test("un lieu dans l'URL n'est lu que s'il est explicite, jamais inventé", () => {
  const lus = analyserMiseEnAvant("Empire romain|30,31,Lieu fictif (exemple de test uniquement)");
  assert.deepEqual(lus.entites, ["Empire romain"]);
  assert.equal(lus.lieux[0]?.nom, "Lieu fictif (exemple de test uniquement)");
  assert.equal(lus.lieux[0]?.latitude, 30);
});
