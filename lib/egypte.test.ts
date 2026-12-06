import assert from "node:assert/strict";
import test from "node:test";
import type { Feature } from "geojson";
import {
  extraireCollection,
  libelleDansLaSource,
  nomAffiche,
  titreFiche,
  noteEgypte,
  preparerCouche,
  toponymesHistoriques,
} from "./egypte.ts";

test("un nom identique à la source n'est pas présenté comme un nom français", () => {
  assert.equal(nomAffiche({ nom_normalise: null, nom_source: "British Africa" }), "British Africa");
  assert.equal(nomAffiche({ nom_normalise: "Ancien Empire", nom_source: "Old Kingdom of Egypt" }), "Ancien Empire");
  assert.equal(nomAffiche({ nom_normalise: "Royaume de Koush", nom_source: "Kingdom of Kush" }), "Royaume de Koush");
  assert.equal(
    libelleDansLaSource({ nom_normalise: "Empire ottoman", nom_source: "Ottoman Empire" }),
    "Empire ottoman (dans la source : Ottoman Empire)",
  );
  assert.equal(libelleDansLaSource({ nom_normalise: null, nom_source: "British Africa" }), "British Africa");
  assert.deepEqual(titreFiche({ nom_normalise: "Civilisation de l'Indus", nom_source: "Indus Valley Civilization" }), {
    titre: "Civilisation de l'Indus",
    nomSource: "Indus Valley Civilization",
  });
  assert.deepEqual(titreFiche({ nom_normalise: null, nom_source: "British Africa" }), {
    titre: "British Africa",
    nomSource: null,
  });
  assert.deepEqual(titreFiche({ nom_normalise: "Ancien Empire", nom_source: "Old Kingdom of Egypt" }), {
    titre: "Ancien Empire",
    nomSource: "Old Kingdom of Egypt",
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

test("l'Égypte non distinguée produit la note d'intégration", () => {
  const note = noteEgypte([
    feature("empire", "Achaemenid Empire", { nom_normalise: "Empire achéménide", non_distinguee_dans_source: true }),
  ]);
  assert.equal(
    note,
    "Ici, l'Égypte fait partie de : Empire achéménide (dans la source : Achaemenid Empire).",
  );
  const sansTraduction = noteEgypte([
    feature("empire", "British Africa", { nom_normalise: null, non_distinguee_dans_source: true }),
  ]);
  assert.equal(
    sansTraduction,
    "Ici, l'Égypte fait partie de l'entité nommée British Africa dans la source.",
  );
  const ottoman = noteEgypte([
    feature("empire", "Ottoman Empire", { nom_normalise: "Empire ottoman", non_distinguee_dans_source: true }),
  ]);
  assert.equal(ottoman, "Ici, l'Égypte fait partie de : Empire ottoman (dans la source : Ottoman Empire).");
});

test("un État qui contient le Caire couvre l'Égypte, même distingué", () => {
  const egypte: Feature = {
    type: "Feature",
    properties: {
      type_entite: "etat",
      nom_normalise: "Royaume lagide",
      nom_source: "Ptolemaic Kingdom",
      non_distinguee_dans_source: false,
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [30, 29],
          [33, 29],
          [33, 31.5],
          [30, 31.5],
          [30, 29],
        ],
      ],
    },
  };
  const iran: Feature = {
    type: "Feature",
    properties: { type_entite: "etat", nom_normalise: "Élam", nom_source: "Elam", non_distinguee_dans_source: false },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [47, 31],
          [50, 31],
          [50, 33],
          [47, 33],
          [47, 31],
        ],
      ],
    },
  };
  assert.equal(
    noteEgypte([iran, egypte]),
    "Ici, l'Égypte fait partie de : Royaume lagide (dans la source : Ptolemaic Kingdom).",
  );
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
