import assert from "node:assert/strict";
import test from "node:test";
import { segmentsNoms, type NomCitable } from "./noms-dans-texte.ts";

const noms: NomCitable[] = [
  { id: "s", titre: "Sarajevo", genre: "entite", latitude: 43.8, longitude: 18.4, date: null, description: null },
  { id: "a", titre: "Attentat de Sarajevo", genre: "evenement", latitude: 43.8, longitude: 18.4, date: "1914", description: null },
  { id: "e", titre: "Éthiopie", genre: "entite", latitude: null, longitude: null, date: null, description: null },
];

test("la première occurrence d'un nom devient un lien, accents et casse ignorés", () => {
  const segments = segmentsNoms("L'attentat de Sarajevo ouvre la crise. Sarajevo reste cité. En ethiopie aussi.", noms);
  const liens = segments.filter((segment) => segment.genre === "nom");
  assert.deepEqual(
    liens.map((segment) => (segment.genre === "nom" ? segment.nom.id : "")),
    ["a", "s", "e"],
  );
  assert.equal(segments.filter((segment) => segment.genre === "nom" && segment.nom.id === "s").length, 1);
});

test("un nom plus long passe avant le nom qu'il contient", () => {
  const segments = segmentsNoms("Attentat de Sarajevo", noms);
  assert.equal(segments.length, 1);
  assert.equal(segments[0]?.genre, "nom");
  if (segments[0]?.genre === "nom") assert.equal(segments[0].nom.id, "a");
});
