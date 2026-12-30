import assert from "node:assert/strict";
import test from "node:test";
import {
  comparerThemesChrono,
  epoquesDuTheme,
  facettesThemes,
  filtrerThemes,
  regionsDuTheme,
  trierThemesChrono,
  type ThemeListe,
} from "./navigation-themes.ts";

function theme(partiel: Partial<ThemeListe> & Pick<ThemeListe, "id" | "titre">): ThemeListe {
  return {
    accroche: null,
    visuelUrl: null,
    visuelAlt: null,
    debutAnnee: null,
    finAnnee: null,
    epoqueLibelle: null,
    regionLibelle: null,
    ordreTrame: null,
    nbSujets: null,
    approximatif: false,
    sujetIds: [],
    ...partiel,
  };
}

const CORPUS: ThemeListe[] = [
  theme({
    id: "bronze",
    titre: "Effondrement des empires",
    accroche: "Vers 1200 avant notre ère",
    debutAnnee: -1360,
    finAnnee: -1050,
    epoqueLibelle: "Âge du bronze",
    regionLibelle: "Méditerranée orientale : Grèce, Anatolie, Chypre, Levant, Égypte et Mésopotamie",
    ordreTrame: 1,
  }),
  theme({
    id: "mongols",
    titre: "L'empire mongol",
    accroche: "Un peuple de bergers",
    debutAnnee: 1120,
    finAnnee: 1368,
    epoqueLibelle: "XIIe-XIVe siècle",
    regionLibelle: "Eurasie, de la Mongolie à la Hongrie, à l'Iran et à la Chine",
    ordreTrame: 2,
  }),
  theme({
    id: "mali",
    titre: "L'or du {interp}Mali{/interp}",
    accroche: "Tombouctou",
    debutAnnee: 1235,
    finAnnee: 1591,
    epoqueLibelle: "XIIIe – XVIe siècle",
    regionLibelle: "Afrique de l'Ouest, Sahara et Maghreb",
    ordreTrame: 3,
  }),
];

test("la recherche ignore la casse, les accents et les balises d'interprétation", () => {
  const filtre = { q: "MEDITERRANEE", epoque: null, region: null, tri: "trame" as const };
  assert.deepEqual(
    filtrerThemes(CORPUS, filtre).map((item) => item.id),
    ["bronze"],
  );
  assert.deepEqual(
    filtrerThemes(CORPUS, { ...filtre, q: "mali" }).map((item) => item.id),
    ["mali"],
  );
  assert.deepEqual(
    filtrerThemes(CORPUS, { ...filtre, q: "xiiie" }).map((item) => item.id),
    ["mali"],
  );
});

test("un thème à cheval sur deux époques correspond aux deux", () => {
  assert.deepEqual(epoquesDuTheme(CORPUS[0]), ["antiquite"]);
  assert.deepEqual(epoquesDuTheme(CORPUS[1]), ["moyen-age"]);
  assert.deepEqual(epoquesDuTheme(CORPUS[2]), ["moyen-age", "temps-modernes"]);
  assert.deepEqual(
    filtrerThemes(CORPUS, { q: "", epoque: "temps-modernes", region: null, tri: "trame" }).map((item) => item.id),
    ["mali"],
  );
});

test("la région se déduit du libellé et n'affiche que les zones présentes", () => {
  assert.ok(regionsDuTheme(CORPUS[1]).includes("russie-eurasie"));
  assert.ok(regionsDuTheme(CORPUS[1]).includes("asie"));
  assert.ok(regionsDuTheme(CORPUS[2]).includes("afrique"));
  const facettes = facettesThemes(CORPUS);
  assert.equal(
    facettes.regions.some((region) => region.id === "ameriques"),
    false,
  );
  assert.deepEqual(
    filtrerThemes(CORPUS, { q: "", epoque: null, region: "afrique", tri: "trame" }).map((item) => item.id),
    ["bronze", "mali"],
  );
  assert.equal(
    filtrerThemes(CORPUS, { q: "", epoque: null, region: "afrique", tri: "trame" }).some((item) => item.id === "mongols"),
    false,
  );
});

test("le tri suit la trame, puis l'ordre chronologique", () => {
  assert.deepEqual(
    filtrerThemes(CORPUS, { q: "", epoque: null, region: null, tri: "trame" }).map((item) => item.id),
    ["bronze", "mongols", "mali"],
  );
  assert.deepEqual(
    filtrerThemes(CORPUS, { q: "", epoque: null, region: null, tri: "chrono" }).map((item) => item.id),
    ["bronze", "mongols", "mali"],
  );
  assert.deepEqual(
    filtrerThemes(CORPUS, { q: "", epoque: null, region: null, tri: "chrono-inverse" }).map((item) => item.id),
    ["mali", "mongols", "bronze"],
  );
});

test("à dates égales ou sans date, le tri chronologique départage par ordre_trame", () => {
  const themes = [
    theme({ id: "tard", titre: "Tard", debutAnnee: 1200, ordreTrame: 2 }),
    theme({ id: "tot", titre: "Tôt", debutAnnee: -3000, ordreTrame: 9 }),
    theme({ id: "egal-b", titre: "Égal B", debutAnnee: 1200, ordreTrame: 4 }),
    theme({ id: "sans-date", titre: "Sans date", debutAnnee: null, ordreTrame: 1 }),
  ];
  assert.deepEqual(
    trierThemesChrono(themes).map((item) => item.id),
    ["tot", "tard", "egal-b", "sans-date"],
  );
  assert.ok(comparerThemesChrono(themes[0], themes[2]) < 0);
});
