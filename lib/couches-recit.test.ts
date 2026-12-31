import assert from "node:assert/strict";
import test from "node:test";
import { hashIdentifiants, idsDepuisFeatures, signatureCouche } from "./couches-recit.ts";

test("la signature d'une couche ne change que si le snapshot ou les identifiants changent", () => {
  const base = {
    annee: 1914,
    idsFrontieres: ["b", "a"],
    idsVilles: ["v1"],
    idsElements: ["e2", "e1"],
    idsSujet: ["e1"],
    tags: ["militaire"],
  };
  const meme = signatureCouche({ ...base, idsFrontieres: ["a", "b"], idsElements: ["e1", "e2"] });
  assert.equal(signatureCouche(base), meme);
  assert.notEqual(signatureCouche(base), signatureCouche({ ...base, annee: 1915 }));
  assert.equal(hashIdentifiants(["b", "a"]), "a|b");
  assert.deepEqual(idsDepuisFeatures([{ properties: { id: "x" } }, { properties: { nom_source: "Tanais" } }]), ["x", "Tanais"]);
});
