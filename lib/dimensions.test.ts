import assert from "node:assert/strict";
import test from "node:test";
import { correspondDimension, dimensionsDemandees, libelleDimension, lireDimensions } from "./dimensions.ts";

test("les dimensions se lisent, se filtrent et gardent leur libellé français", () => {
  assert.deepEqual(dimensionsDemandees("militaire,politique"), ["militaire", "politique"]);
  assert.deepEqual(dimensionsDemandees(["economique", "inconnu"]), ["economique"]);
  assert.deepEqual(lireDimensions(["religieuse", "religieuse", "culturelle"]), ["religieuse", "culturelle"]);
  assert.equal(libelleDimension("economique"), "Économique");
  assert.equal(correspondDimension([], null, []), true);
  assert.equal(correspondDimension(["politique"], "politique", ["militaire"]), false);
  assert.equal(correspondDimension(["politique", "militaire"], "politique", ["militaire"]), true);
  assert.equal(correspondDimension([], "scientifique", ["scientifique"]), true);
});
