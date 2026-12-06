import assert from "node:assert/strict";
import test from "node:test";
import { anneeLaPlusProche, positionAnnee, segmentsVisuels } from "./echelle.ts";

test("−3000 → 50 occupe moins de place que 50 → 1960", () => {
  const segments = segmentsVisuels(-3000, 2024);
  const ancien = positionAnnee(50, segments) - positionAnnee(-3000, segments);
  const recent = positionAnnee(1960, segments) - positionAnnee(50, segments);
  assert.ok(ancien < recent);
  let precedente = -1;
  for (const annee of [-3000, -196, 50, 476, 1492, 1789, 1960, 2024]) {
    const position = positionAnnee(annee, segments);
    assert.ok(position >= precedente);
    precedente = position;
  }
});

test("le curseur s'aimante à la date disponible la plus proche", () => {
  const annees = [-3000, -196, 1960];
  const segments = segmentsVisuels(-3000, 2024);
  const cible = positionAnnee(1970, segments);
  assert.equal(anneeLaPlusProche(cible, annees, segments), 1960);
});
