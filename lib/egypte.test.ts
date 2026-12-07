import assert from "node:assert/strict";
import test from "node:test";
import type { Feature } from "geojson";
import {
  extraireCollection,
  libelleDansLaSource,
  nomAffiche,
  titreFiche,
  preparerCouche,
  toponymesHistoriques,
} from "./egypte.ts";

test("un nom identique à la source n'est pas présenté comme un nom français", () => {
  assert.equal(nomAffiche({ nom_normalise: null, nom_source: "British Africa" }), "Entité sans nom");
  assert.equal(nomAffiche({ nom_normalise: "Ancien Empire", nom_source: "Old Kingdom of Egypt" }), "Ancien Empire");
  assert.equal(nomAffiche({ nom_normalise: "Royaume de Koush", nom_source: "Kingdom of Kush" }), "Royaume de Koush");
  assert.equal(libelleDansLaSource({ nom_normalise: "Empire ottoman", nom_source: "Ottoman Empire" }), "Empire ottoman");
  assert.equal(libelleDansLaSource({ nom_normalise: null, nom_source: "British Africa" }), "entité sans nom");
  assert.deepEqual(titreFiche({ nom_normalise: "Civilisation de l'Indus", nom_source: "Indus Valley Civilization" }), {
    titre: "Civilisation de l'Indus",
    nomSource: null,
  });
  assert.deepEqual(titreFiche({ nom_normalise: null, nom_source: "British Africa" }), {
    titre: "Entité sans nom",
    nomSource: null,
  });
  assert.deepEqual(titreFiche({ nom_normalise: "Ancien Empire", nom_source: "Old Kingdom of Egypt" }), {
    titre: "Ancien Empire",
    nomSource: null,
  });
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

test("l'ordre des clés du JSON n'est pas requis", () => {
  const brut = JSON.parse(
    '{"features":[{"geometry":{"coordinates":[[[0,0],[1,0],[1,1],[0,0]]],"type":"Polygon"},"properties":{"nom_source":"Ottoman Empire","nom_normalise":"Empire ottoman"},"type":"Feature"}],"type":"FeatureCollection"}',
  );
  const collection = extraireCollection(brut);
  assert.equal(collection?.type, "FeatureCollection");
  assert.equal(collection?.features.length, 1);
  assert.equal(collection?.features[0].properties?.nom_normalise, "Empire ottoman");
  assert.equal(collection?.features[0].properties?.nom_source, "Ottoman Empire");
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
