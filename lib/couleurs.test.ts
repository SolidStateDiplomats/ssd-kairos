import assert from "node:assert/strict";
import test from "node:test";
import { attribuerIndices, distancePerceptuelle } from "./couleurs.ts";

const VOISINS_196 = [
  "Kingdom of Bithynia",
  "Ankhwennefer",
  "Galatia",
  "Atropatene",
  "Kingdom of Kush",
  "Antigonid Macedonia",
  "Kingdom of Pontus",
  "Kingdom of Pergamon",
  "Minaeans",
  "Paphlagonia",
  "Sabaeans",
  "Kingdom of Cappadocia",
  "Hadhramaut",
  "Ptolemaic Kingdom",
  "Greek City-States",
  "Seleucid Empire",
];

test("Séleucides et Koush reçoivent des couleurs stables et distinctes", () => {
  const entrees = VOISINS_196.map((cle, index) => ({
    cle,
    boite: { minLon: index, minLat: 0, maxLon: index + 0.3, maxLat: 1 },
  }));
  const indices = attribuerIndices(entrees);
  const encore = attribuerIndices(entrees);
  assert.equal(indices.get("Seleucid Empire"), encore.get("Seleucid Empire"));
  assert.notEqual(indices.get("Seleucid Empire"), indices.get("Kingdom of Kush"));
  assert.ok(
    distancePerceptuelle(indices.get("Seleucid Empire") ?? 0, indices.get("Kingdom of Kush") ?? 0) >= 45,
  );
  assert.equal(new Set(indices.values()).size, VOISINS_196.length);
});

test("deux voisins ne partagent pas la même couleur quand la carte est dense", () => {
  const entrees = Array.from({ length: 30 }, (_, index) => ({
    cle: `Entité ${String(index).padStart(2, "0")}`,
    boite: { minLon: index * 0.2, minLat: 0, maxLon: index * 0.2 + 0.35, maxLat: 1 },
  }));
  const indices = attribuerIndices(entrees);
  for (let index = 0; index < entrees.length - 1; index += 1) {
    assert.notEqual(indices.get(entrees[index].cle), indices.get(entrees[index + 1].cle));
  }
});
