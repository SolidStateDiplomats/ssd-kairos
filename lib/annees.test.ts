import assert from "node:assert/strict";
import test from "node:test";
import { formaterAnnee } from "./annees.ts";

test("une année négative se lit av. J.-C., une positive reste un nombre", () => {
  assert.equal(formaterAnnee(-196), "196 av. J.-C.");
  assert.equal(formaterAnnee(-3000), "3000 av. J.-C.");
  assert.equal(formaterAnnee(50), "50");
  assert.equal(formaterAnnee(1960), "1960");
  assert.equal(formaterAnnee(0), "0");
});
