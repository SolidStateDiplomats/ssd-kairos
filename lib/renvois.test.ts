import assert from "node:assert/strict";
import test from "node:test";
import { liensRenvois } from "./renvois.ts";
import type { ReferenceEpisode } from "./donnees.ts";

function reference(partiel: Partial<ReferenceEpisode>): ReferenceEpisode {
  return {
    ordre: 1,
    passage: null,
    faitId: null,
    faitEnonce: null,
    sourceId: "source-a",
    sourceTitre: null,
    sourceAuteur: null,
    sourceUrl: null,
    sourceLicence: null,
    sourceAttribution: null,
    ...partiel,
  };
}

test("un code présent dans une seule source devient un lien vers elle", () => {
  const liens = liensRenvois("Burckhardt quitte Assouan [J01].", [
    reference({ passage: "quitte Assouan [J01]", sourceId: "burckhardt" }),
  ]);
  assert.equal(liens.get("J01"), "#source-burckhardt");
});

test("un code ambigu ou absent pointe vers la section des sources", () => {
  const liens = liensRenvois("Temples [F30] et code orphelin [Z99].", [
    reference({ ordre: 1, passage: "sauvetage [F30]", sourceId: "a" }),
    reference({ ordre: 2, passage: "encore [F30]", sourceId: "b" }),
  ]);
  assert.equal(liens.get("F30"), "#sources");
  assert.equal(liens.get("Z99"), "#sources");
});
