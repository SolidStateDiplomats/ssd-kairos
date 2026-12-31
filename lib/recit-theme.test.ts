import assert from "node:assert/strict";
import test from "node:test";
import {
  anneePivotRecit,
  delaiLectureRecit,
  empriseRecit,
  etapeDepuisUrl,
  etapePrecedente,
  etapeSuivante,
  libelleEtape,
  medianeAnnees,
  phrasesRecit,
  delaiApparitionRecit,
  dureeVolRecit,
  zoomRecentrageEvenement,
  ZOOM_NATIF_RELIEF,
  ZOOM_POINT_RECIT,
} from "./recit-theme.ts";

test("l'année du récit prend le pivot, sinon la médiane, sinon le début du thème", () => {
  assert.equal(anneePivotRecit({ pivot: -1600, anneesEvenements: [-1500, -1400], debutTheme: -2600 }), -1600);
  assert.equal(anneePivotRecit({ pivot: null, anneesEvenements: [-1900, -1700, -1500], debutTheme: -2600 }), -1700);
  assert.equal(medianeAnnees([-10, 10]), 0);
  assert.equal(anneePivotRecit({ pivot: null, anneesEvenements: [], debutTheme: 1606 }), 1606);
  assert.equal(anneePivotRecit({ pivot: null, anneesEvenements: [], debutTheme: null }), null);
});

test("l'emprise distingue un point unique, plusieurs lieux et l'absence de coordonnées", () => {
  assert.deepEqual(empriseRecit([]), { genre: "vide" });
  assert.deepEqual(empriseRecit([{ latitude: 27.3, longitude: 68.1 }]), {
    genre: "point",
    latitude: 27.3,
    longitude: 68.1,
    zoom: 6,
  });
  assert.deepEqual(
    empriseRecit([
      { latitude: 27, longitude: 68 },
      { latitude: 31, longitude: 74 },
    ]),
    { genre: "bornes", sud: 27, ouest: 68, nord: 31, est: 74 },
  );
});

test("les étapes avancent, reculent et se lisent depuis l'URL", () => {
  assert.equal(etapeDepuisUrl("3", 7), 3);
  assert.equal(etapeDepuisUrl("0", 7), 1);
  assert.equal(etapeDepuisUrl("99", 7), 7);
  assert.equal(etapeSuivante(3, 7), 4);
  assert.equal(etapeSuivante(7, 7), 7);
  assert.equal(etapePrecedente(1, 7), 1);
  assert.equal(etapePrecedente(3, 7), 2);
  assert.equal(libelleEtape(3, 7), "Étape 3/7");
  assert.deepEqual(phrasesRecit("Une phrase. Une deuxième. Une troisième."), ["Une phrase.", "Une deuxième."]);
  assert.ok(delaiLectureRecit("court") >= 10000);
  assert.ok(delaiLectureRecit("x".repeat(800)) <= 12000);
});

test("le recentrage d'un événement reste au zoom d'étape, sans dépasser le fond natif", () => {
  assert.equal(zoomRecentrageEvenement(), ZOOM_POINT_RECIT);
  assert.equal(zoomRecentrageEvenement() <= ZOOM_NATIF_RELIEF, true);
});

test("le vol et l'apparition des points s'annulent si le mouvement est réduit", () => {
  assert.equal(dureeVolRecit(false), 1.8);
  assert.equal(dureeVolRecit(true), 0);
  assert.equal(dureeVolRecit(false, 2), 0.9);
  assert.equal(delaiApparitionRecit(0, false), 0);
  assert.equal(delaiApparitionRecit(3, false), 240);
  assert.equal(delaiApparitionRecit(3, false, 2), 120);
  assert.equal(delaiApparitionRecit(3, true), 0);
});
