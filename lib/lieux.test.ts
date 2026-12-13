import assert from "node:assert/strict";
import test from "node:test";
import { nomAncien } from "./lieux.ts";

test("le nom ancien s'affiche, pas le nom actuel ni un titre anglais", () => {
  assert.equal(nomAncien("Soldaia"), "Soldaia");
  assert.equal(nomAncien("Etilia"), "Etilia");
  assert.equal(nomAncien("Tanais"), "Tanais");
  assert.equal(nomAncien("Nile River"), null);
  assert.equal(nomAncien("The Great Pyramid at Giza"), null);
  assert.equal(nomAncien("types : river"), null);
  assert.equal(nomAncien("  "), null);
});

