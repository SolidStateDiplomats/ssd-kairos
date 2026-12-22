import assert from "node:assert/strict";
import test from "node:test";
import { tagsDepuis, type ElementAnnee } from "./carte-couches.ts";
import {
  compteursExplorer,
  elementsVisibles,
  decalerAnnee,
  fenetreTemporelle,
  lireEtatExplorer,
  pasTemporel,
  snapshotVoisin,
  serialiserEtatExplorer,
  COUCHES_DEFAUT,
} from "./explorer.ts";

const ELEMENTS: ElementAnnee[] = [
  {
    id: "e1",
    elementType: "evenement",
    titre: "Bataille",
    entiteType: null,
    latitude: 1,
    longitude: 2,
    dateLibelle: null,
    debutAnnee: 1200,
    finAnnee: 1200,
    descriptionCourte: null,
    tags: ["militaire", "politique"],
  },
  {
    id: "e2",
    elementType: "evenement",
    titre: "Sans tag",
    entiteType: null,
    latitude: 1,
    longitude: 2,
    dateLibelle: null,
    debutAnnee: 1200,
    finAnnee: 1200,
    descriptionCourte: null,
    tags: [],
  },
  {
    id: "p1",
    elementType: "entite",
    titre: "Gengis",
    entiteType: "personne",
    latitude: 1,
    longitude: 2,
    dateLibelle: null,
    debutAnnee: 1162,
    finAnnee: 1227,
    descriptionCourte: null,
    tags: [],
  },
];

test("la fenêtre temporelle s'élargit dans l'Antiquité et se resserre au XXe", () => {
  assert.equal(fenetreTemporelle(-500), 150);
  assert.equal(fenetreTemporelle(1200), 50);
  assert.equal(fenetreTemporelle(1850), 15);
});

test("les pas et les snapshots voisins suivent l'époque", () => {
  assert.deepEqual(pasTemporel(-200), { petit: 50, grand: 200 });
  assert.deepEqual(pasTemporel(1200), { petit: 25, grand: 100 });
  assert.deepEqual(pasTemporel(1900), { petit: 10, grand: 50 });
  const annees = [1200, 1250, 1300];
  assert.equal(snapshotVoisin(annees, 1250, -1), 1200);
  assert.equal(snapshotVoisin(annees, 1250, 1), 1300);
  assert.equal(decalerAnnee(annees, 1250, 40), 1300);
});

test("les compteurs et le filtre ignorent un événement sans tag", () => {
  const compteurs = compteursExplorer(ELEMENTS);
  assert.equal(compteurs.tags.militaire, 1);
  assert.equal(compteurs.tags.nature, 0);
  assert.equal(compteurs.types.personne, 1);
  assert.equal(compteurs.evenementsSansTag, 1);
  assert.deepEqual(tagsDepuis(null), []);
  assert.deepEqual(
    elementsVisibles(ELEMENTS, { ...COUCHES_DEFAUT, tags: ["militaire"], types: [] }).map((item) => item.id),
    ["e1"],
  );
});

test("l'état de l'explorateur se relit depuis l'URL", () => {
  const texte = serialiserEtatExplorer({
    annee: 1250,
    couches: { frontieres: true, villes: false, tags: ["culture"], types: ["lieu"] },
    lat: 41.005,
    lng: 28.97,
    zoom: 5,
  });
  const etat = lireEtatExplorer(new URLSearchParams(texte), 1000);
  assert.equal(etat.annee, 1250);
  assert.equal(etat.couches.villes, false);
  assert.deepEqual(etat.couches.tags, ["culture"]);
  assert.deepEqual(etat.couches.types, ["lieu"]);
  assert.equal(etat.zoom, 5);
  const defaut = lireEtatExplorer(new URLSearchParams(), 1250);
  assert.equal(defaut.couches.frontieres, true);
  assert.equal(defaut.couches.villes, true);
  assert.deepEqual(defaut.couches.tags, []);
});
