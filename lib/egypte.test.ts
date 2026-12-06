import assert from "node:assert/strict";
import test from "node:test";
import type { Feature } from "geojson";
import { nomAffiche, noteEgypte, preparerCouche, toponymesHistoriques } from "./egypte.ts";

test("un nom identique à la source n'est pas présenté comme un nom français", () => {
  assert.equal(
    nomAffiche({ nom_normalise: "Kingdom of Kush", nom_source: "Kingdom of Kush" }),
    "nom dans la source : Kingdom of Kush",
  );
  assert.equal(nomAffiche({ nom_normalise: "Royaume de Koush", nom_source: "Kingdom of Kush" }), "Royaume de Koush");
});

test("les sous-zones dérivées ne sont pas dessinées", () => {
  const couche = preparerCouche({
    type: "FeatureCollection",
    features: [
      feature("sous_zone_derivee", "Inventée"),
      feature("etat", "Royaume lagide"),
    ],
  });
  assert.equal(couche.features.length, 1);
  assert.equal(couche.features[0].properties?.nom_source, "Royaume lagide");
});

test("l'Égypte non distinguée produit la note d'intégration", () => {
  const note = noteEgypte([
    feature("empire", "Achaemenid Empire", { nom_normalise: "Empire achéménide", non_distinguee_dans_source: true }),
  ]);
  assert.equal(note, "Égypte non distinguée dans la source (intégrée à Empire achéménide).");
});

test("aucun toponyme historique n'est inventé", () => {
  assert.deepEqual(toponymesHistoriques([feature("etat", "Royaume lagide")]), []);
});

function feature(
  type: string,
  nom: string,
  extra: Record<string, unknown> = {},
): Feature {
  return {
    type: "Feature",
    properties: { type_entite: type, nom_source: nom, ...extra },
    geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
  };
}
