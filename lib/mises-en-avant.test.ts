import assert from "node:assert/strict";
import test from "node:test";
import { LIEU_FICTIF_TEST, lieuxParDefaut, normaliserLieux } from "./mises-en-avant.ts";

test("la couche des lieux de la semaine est vide, l'exemple fictif reste hors de l'application", () => {
  assert.deepEqual(lieuxParDefaut(), []);
  assert.match(LIEU_FICTIF_TEST.nom, /fictif/i);
  assert.equal(lieuxParDefaut().includes(LIEU_FICTIF_TEST), false);
  assert.equal(normaliserLieux([LIEU_FICTIF_TEST]).length, 1);
  assert.equal(normaliserLieux(lieuxParDefaut()).length, 0);
});
