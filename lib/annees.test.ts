import assert from "node:assert/strict";
import test from "node:test";
import { formaterAnnee, formaterAnneeEre } from "./annees.ts";

test("les années négatives portent av. J.-C., les positives restent nues", () => {
  assert.equal(formaterAnnee(-196), "196 av. J.-C.");
  assert.equal(formaterAnnee(-3000), "3000 av. J.-C.");
  assert.equal(formaterAnnee(50), "50");
  assert.equal(formaterAnnee(121), "121");
  assert.equal(formaterAnnee(1900), "1900");
  assert.equal(formaterAnnee(1960), "1960");
  assert.equal(formaterAnnee(0), "0");
});

test("l'ère est écrite pour la lecture, y compris une année positive", () => {
  assert.equal(formaterAnneeEre(-3000), "3000 av. J.-C.");
  assert.equal(formaterAnneeEre(-50), "50 av. J.-C.");
  assert.equal(formaterAnneeEre(50), "50 apr. J.-C.");
  assert.equal(formaterAnneeEre(1960), "1960 apr. J.-C.");
  assert.equal(formaterAnneeEre(0), "0");
});
