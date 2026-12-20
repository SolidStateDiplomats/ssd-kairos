import assert from "node:assert/strict";
import test from "node:test";
import {
  facettesTypes,
  filtrerEntites,
  filtrerEvenements,
  type EntiteCatalogue,
  type EvenementCatalogue,
} from "./catalogue-fiches.ts";

const ENTITES: EntiteCatalogue[] = [
  {
    id: "1",
    titre: "Trébizonde",
    type: "lieu",
    dateLibelle: null,
    debutAnnee: -756,
    finAnnee: null,
    approximatif: true,
    description: "Port de la mer Noire",
    nomsAnciens: ["Τραπεζοῦς", "Trebisonda"],
    themeIds: ["t1"],
    themeTitre: "Venise",
    nbSujets: 2,
  },
  {
    id: "2",
    titre: "Gengis Khan",
    type: "personne",
    dateLibelle: null,
    debutAnnee: 1162,
    finAnnee: 1227,
    approximatif: false,
    description: "Fondateur",
    nomsAnciens: [],
    themeIds: ["t2"],
    themeTitre: "Mongols",
    nbSujets: 5,
  },
];

const EVENEMENTS: EvenementCatalogue[] = [
  {
    id: "e1",
    titre: "Prise de Bagdad",
    dateLibelle: "1258",
    debutAnnee: 1258,
    finAnnee: 1258,
    approximatif: false,
    description: "Les Mongols prennent la ville",
    lieu: "Bagdad",
    themeIds: ["t2"],
    themeTitre: "Mongols",
  },
  {
    id: "e2",
    titre: "Marathon",
    dateLibelle: null,
    debutAnnee: -490,
    finAnnee: -490,
    approximatif: false,
    description: null,
    lieu: null,
    themeIds: ["t3"],
    themeTitre: "Grèce",
  },
];

test("la recherche d'entité lit le nom, le nom ancien et la description, sans accent", () => {
  const base = { type: null, epoque: null, theme: null, tri: "alpha" as const, page: 1 };
  assert.deepEqual(
    filtrerEntites(ENTITES, { ...base, q: "trebizonde" }).map((item) => item.id),
    ["1"],
  );
  assert.deepEqual(
    filtrerEntites(ENTITES, { ...base, q: "trebisonda" }).map((item) => item.id),
    ["1"],
  );
  assert.deepEqual(
    filtrerEntites(ENTITES, { ...base, q: "fondateur" }).map((item) => item.id),
    ["2"],
  );
});

test("les pastilles de type et le tri par sujets suivent le catalogue", () => {
  assert.deepEqual(
    facettesTypes(ENTITES).map((item) => item.id),
    ["personne", "lieu"],
  );
  assert.deepEqual(
    filtrerEntites(ENTITES, { q: "", type: "lieu", epoque: null, theme: null, tri: "alpha", page: 1 }).map((item) => item.id),
    ["1"],
  );
  assert.deepEqual(
    filtrerEntites(ENTITES, { q: "", type: null, epoque: null, theme: null, tri: "sujets", page: 1 }).map((item) => item.id),
    ["2", "1"],
  );
});

test("les événements se filtrent par époque, années et recherche", () => {
  assert.deepEqual(
    filtrerEvenements(EVENEMENTS, { q: "mongols", epoque: null, theme: null, de: null, a: null, tri: "chrono", page: 1 }).map(
      (item) => item.id,
    ),
    ["e1"],
  );
  assert.deepEqual(
    filtrerEvenements(EVENEMENTS, { q: "", epoque: "antiquite", theme: null, de: null, a: null, tri: "chrono", page: 1 }).map(
      (item) => item.id,
    ),
    ["e2"],
  );
  assert.deepEqual(
    filtrerEvenements(EVENEMENTS, { q: "", epoque: null, theme: null, de: 1200, a: 1300, tri: "chrono-inverse", page: 1 }).map(
      (item) => item.id,
    ),
    ["e1"],
  );
});
