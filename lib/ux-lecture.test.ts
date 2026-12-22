import assert from "node:assert/strict";
import test from "node:test";
import { pointsSynthese } from "./carte-synthese.ts";
import { classesPreferences, LIBELLE_PARAMETRES_AFFICHAGE, lirePreferences } from "./preferences-lecture.ts";
import {
  definirSujetLu,
  enregistrerDernierSujet,
  lireDernierSujet,
  progressionTheme,
  type StockageLecture,
} from "./suivi-lecture.ts";
import { themesLies } from "./themes-lies.ts";

function memoire(): StockageLecture {
  const data = new Map<string, string>();
  return {
    getItem: (cle) => data.get(cle) ?? null,
    setItem: (cle, valeur) => {
      data.set(cle, valeur);
    },
  };
}

test("les thèmes liés privilégient les lieux partagés puis le chevauchement", () => {
  const lies = themesLies("a", [
    { id: "a", titre: "Mongols", debutAnnee: 1200, finAnnee: 1260, entites: ["gengis", "karakorum"], lieux: ["karakorum"] },
    { id: "b", titre: "Russie", debutAnnee: 1220, finAnnee: 1480, entites: ["karakorum"], lieux: ["karakorum"] },
    { id: "c", titre: "Peste", debutAnnee: 1347, finAnnee: 1352, entites: ["florence"], lieux: ["florence"] },
    { id: "d", titre: "Croisades", debutAnnee: 1096, finAnnee: 1291, entites: ["gengis"], lieux: [] },
  ]);
  assert.deepEqual(
    lies.map((theme) => theme.id),
    ["b", "d"],
  );
});

test("le suivi retient les sujets lus et le dernier sujet", () => {
  const stockage = memoire();
  definirSujetLu(stockage, "s1", true);
  definirSujetLu(stockage, "s2", true);
  definirSujetLu(stockage, "s1", false);
  assert.deepEqual(progressionTheme(["s1", "s2", "s3"], ["s2"]), { lus: 1, total: 3 });
  enregistrerDernierSujet(stockage, { id: "s2", titre: "Karakorum", themeId: "t1", themeTitre: "Mongols" }, 10);
  assert.equal(lireDernierSujet(stockage)?.titre, "Karakorum");
});

test("la carte de synthèse déduplique et garde l'élément clé", () => {
  const points = pointsSynthese([
    { id: "1", titre: "Karakorum", genre: "entite", latitude: 47, longitude: 102, geojson: null, cle: false, sousType: "lieu", date: null },
    { id: "1", titre: "Karakorum", genre: "entite", latitude: 47, longitude: 102, geojson: null, cle: true, sousType: "lieu", date: null },
    { id: "2", titre: "Sans lieu", genre: "evenement", latitude: null, longitude: null, geojson: null, cle: false, sousType: null, date: null },
  ]);
  assert.equal(points.length, 1);
  assert.equal(points[0]?.cle, true);
});

test("les préférences ignorent une valeur inconnue", () => {
  assert.deepEqual(lirePreferences('{"theme":"sombre","taille":"grand"}'), { theme: "sombre", taille: "grand" });
  assert.deepEqual(lirePreferences('{"theme":"neon"}'), { theme: "clair", taille: "normal" });
  assert.deepEqual(classesPreferences({ theme: "sepia", taille: "tres-grand" }), ["lecture-sepia", "texte-tres-grand"]);
});

test("le bouton d'affichage se nomme Paramètres d'affichage", () => {
  assert.equal(LIBELLE_PARAMETRES_AFFICHAGE, "Paramètres d'affichage");
});
