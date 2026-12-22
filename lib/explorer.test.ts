import assert from "node:assert/strict";
import test from "node:test";
import { tagsDepuis, type ElementAnnee } from "./carte-couches.ts";
import {
  compteursExplorer,
  elementsVisibles,
  decalerAnnee,
  fenetreTemporelle,
  lireEtatExplorer,
  ciblePanneauExplorer,
  elementGroupeDepuis,
  estVueLecture,
  libelleRetourGroupe,
  nombreCouchesActives,
  ongletsMobileExplorer,
  COTE_PANNEAU_ELEMENT_EXPLORER,
  COTE_PANNEAU_LECTURE_EXPLORER,
  HAUTEUR_FRISE_MOBILE_MAX,
  ONGLET_POINT_MOBILE,
  POSITION_ATTRIBUTION_EXPLORER,
  Z_INDEX_MENU_COUCHES_EXPLORER,
  Z_INDEX_PANNEAU_EXPLORER,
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

test("le compteur de couches et la séparation lecture / élément restent distincts", () => {
  assert.equal(nombreCouchesActives(COUCHES_DEFAUT), 2);
  assert.equal(nombreCouchesActives({ frontieres: true, villes: true, tags: ["culture"], types: ["lieu"] }), 4);
  assert.equal(estVueLecture("sujet"), true);
  assert.equal(estVueLecture("parcours"), true);
  assert.equal(estVueLecture("entite"), false);
  assert.equal(estVueLecture("zone"), false);
  assert.equal(ciblePanneauExplorer("sujet"), "lecture");
  assert.equal(ciblePanneauExplorer("parcours"), "lecture");
  assert.equal(ciblePanneauExplorer("entite"), "element");
  assert.equal(ciblePanneauExplorer("evenement"), "element");
  assert.equal(ciblePanneauExplorer("zone"), "element");
  assert.equal(ciblePanneauExplorer("groupe"), "element");
  assert.equal(ongletsMobileExplorer(true, true), true);
  assert.equal(ongletsMobileExplorer(true, false), false);
  assert.equal(ongletsMobileExplorer(false, true), false);
});

test("l'attribution et les panneaux de l'explorateur restent au-dessus de Leaflet", () => {
  assert.equal(POSITION_ATTRIBUTION_EXPLORER, "bottomleft");
  assert.equal(Z_INDEX_PANNEAU_EXPLORER, 1200);
  assert.equal(Z_INDEX_MENU_COUCHES_EXPLORER, 2000);
  assert.ok(Z_INDEX_PANNEAU_EXPLORER > 1000);
  assert.ok(Z_INDEX_MENU_COUCHES_EXPLORER > Z_INDEX_PANNEAU_EXPLORER);
  assert.ok(Z_INDEX_MENU_COUCHES_EXPLORER < 3000);
});

test("sur bureau, le sujet est à gauche et la fiche d'élément à droite", () => {
  assert.equal(COTE_PANNEAU_LECTURE_EXPLORER, "gauche");
  assert.equal(COTE_PANNEAU_ELEMENT_EXPLORER, "droite");
});

test("un groupe ouvre la liste des éléments puis le retour ramène à cette liste", () => {
  const groupe = ELEMENTS.filter((item) => item.id === "e1" || item.elementType === "entite").map(elementGroupeDepuis);
  assert.equal(groupe.length >= 2, true);
  assert.equal(libelleRetourGroupe(5), "← Retour aux 5 éléments");
  assert.equal(libelleRetourGroupe(groupe.length), `← Retour aux ${groupe.length} éléments`);
  assert.equal(groupe[0]?.nom, "Bataille");
  assert.match(groupe[0]?.typeOuTags ?? "", /Militaire/);
  const fiche = { genre: "evenement" as const, id: groupe[0]!.id };
  assert.equal(ciblePanneauExplorer(fiche.genre), "element");
  assert.equal(ciblePanneauExplorer("groupe"), "element");
});

test("sur mobile, l'onglet du point et la frise restent compacts", () => {
  assert.equal(ONGLET_POINT_MOBILE, "Point");
  assert.ok(HAUTEUR_FRISE_MOBILE_MAX <= 80);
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
  assert.equal(defaut.annee, 1250);
  assert.equal(defaut.couches.frontieres, true);
  assert.equal(defaut.couches.villes, true);
  assert.deepEqual(defaut.couches.tags, []);
});
