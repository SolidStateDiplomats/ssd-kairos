import assert from "node:assert/strict";
import test from "node:test";
import {
  acteursDepuis,
  acteursFenetre,
  positionPrecise,
  constellation,
  couvreAnnee,
  dansEmprise,
  evenementAttenue,
  evenementsDepuis,
  evenementsFenetre,
  grouperActeurs,
  liensDepuis,
  roleCourt,
} from "./fenetre-recit.ts";

const acteurs = acteursDepuis([
  {
    sujet_id: "s1",
    entite_id: "e1",
    type: "personne",
    titre: "Chinghis",
    date_libelle: "1162 – 1227",
    debut_annee: 1162,
    fin_annee: 1227,
    description_courte: "Fondateur de l'Empire mongol. Il unit les tribus.",
    latitude: null,
    longitude: null,
  },
  {
    sujet_id: "s2",
    entite_id: "e1",
    type: "personne",
    titre: "Chinghis",
    debut_annee: 1162,
    fin_annee: 1227,
  },
  {
    sujet_id: "s1",
    entite_id: "e2",
    type: "lieu",
    titre: "Onon",
    latitude: 48.8,
    longitude: 108.8,
  },
  {
    sujet_id: "s2",
    entite_id: "e3",
    type: "peuple",
    titre: "Les Mongols",
    debut_annee: 1200,
    fin_annee: 1300,
    latitude: 10,
    longitude: 10,
  },
]);

test("la fenêtre garde l'année couverte et l'emprise visible", () => {
  assert.equal(couvreAnnee(1162, 1227, 1206), true);
  assert.equal(couvreAnnee(1162, 1227, 1300), false);
  assert.equal(dansEmprise(48.8, 108.8, { sud: 40, ouest: 100, nord: 55, est: 120 }), true);
  assert.equal(dansEmprise(10, 10, { sud: 40, ouest: 100, nord: 55, est: 120 }), false);
  assert.equal(dansEmprise(null, null, { sud: 40, ouest: 100, nord: 55, est: 120 }), true);
});

test("les acteurs se dédoublonnent, se groupent et gardent le sujet en tête", () => {
  assert.equal(acteurs.length, 3);
  assert.deepEqual(acteurs[0]?.sujetIds, ["s1", "s2"]);
  assert.equal(roleCourt("Fondateur de l'Empire mongol. Il unit les tribus."), "Fondateur de l'Empire mongol.");
  const visibles = acteursFenetre(acteurs, "s1", 1206, { sud: 40, ouest: 100, nord: 55, est: 120 });
  assert.deepEqual(
    visibles.map((acteur) => acteur.id),
    ["e1", "e2"],
  );
  const groupes = grouperActeurs(visibles, "s1");
  assert.deepEqual(
    groupes.map((groupe) => groupe.libelle),
    ["Personnes", "Lieux"],
  );
});

test("les événements se trient, se filtrent par tag et atténuent la carte", () => {
  const evenements = evenementsDepuis(
    [
      { sujet_id: "s1", evenement_id: "v2", titre: "Marne", debut_annee: 1914, latitude: 48.9, longitude: 3.0 },
      { sujet_id: "s1", evenement_id: "v1", titre: "Sarajevo", debut_annee: 1914, latitude: 43.8, longitude: 18.4 },
      { sujet_id: "s1", evenement_id: "v3", titre: "Verdun", debut_annee: 1916, latitude: 49.1, longitude: 5.3 },
    ],
    new Map([
      ["v1", ["politique"]],
      ["v2", ["militaire"]],
      ["v3", ["militaire"]],
    ]),
  );
  const filtres = evenementsFenetre(evenements, "s1", 1914, null, ["militaire"]);
  assert.deepEqual(
    filtres.map((evenement) => evenement.titre),
    ["Marne"],
  );
  assert.equal(evenementAttenue(["politique"], ["militaire"]), true);
  assert.equal(evenementAttenue(["militaire"], ["militaire"]), false);
  assert.equal(evenementAttenue(["politique"], []), false);
});

test("la constellation n'apparaît que si deux liens tiennent entre les acteurs visibles", () => {
  const liens = liensDepuis([
    { sujet_id: "s1", source_id: "e1", source_titre: "Chinghis", cible_id: "e2", cible_titre: "Onon", relation: "situé dans" },
    { sujet_id: "s1", source_id: "e1", source_titre: "Chinghis", cible_id: "e2", cible_titre: "Onon", relation: "voyage vers" },
    { sujet_id: "s1", connexion_id: "x", source_id: "e1", source_titre: "Chinghis", cible_id: "manquant", cible_titre: "Ailleurs", relation: "affronte" },
  ]);
  const graphe = constellation(acteurs, liens, "s1");
  assert.equal(graphe?.noeuds.length, 2);
  assert.equal(graphe?.aretes.length, 2);
  assert.equal(constellation(acteurs, liens.slice(0, 1), "s1"), null);
});

test("une position n'est précise que si les coordonnées existent et ne sont pas approximatives", () => {
  assert.deepEqual(positionPrecise(49.61, 6.13, false), { latitude: 49.61, longitude: 6.13 });
  assert.equal(positionPrecise(49.61, 6.13, true), null);
  assert.equal(positionPrecise(null, 6.13, false), null);
  assert.equal(positionPrecise(49.61, null, false), null);
});
