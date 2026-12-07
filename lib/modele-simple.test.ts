import assert from "node:assert/strict";
import test from "node:test";
import {
  assemblerModele,
  citationsDuModele,
  fiabiliteASignaler,
  libellePeriode,
  lireModeleSimple,
  lieuxDepuisOu,
} from "./modele-simple.ts";

const episode = "11111111-1111-4111-8111-111111111111";

test("sans ligne dans les trois vues, l'épisode garde l'ancien modèle", () => {
  const modele = assemblerModele([], [], [], [{ annee: 1206, ouest: 90, sud: 40, est: 120, nord: 55, cadre_explicite: true }]);
  assert.equal(modele.actif, false);
  assert.equal(modele.cadrage?.annee, 1206);
});

test("une seule fiche Qui bascule l'épisode et trie par ordre", () => {
  const modele = assemblerModele(
    [
      {
        evenement_id: "b",
        ordre: 2,
        titre: "Fondation de Karakorum",
        date_libelle: null,
        debut_annee: 1235,
        fin_annee: 1235,
        lieu_nom: "Karakorum",
        source_libelle: "Yule",
        source_url: "https://exemple.test/yule",
        fiabilite: "établie",
      },
      {
        evenement_id: "a",
        ordre: 1,
        titre: "Élection de Chinghis",
        date_libelle: "1206",
        lieu_nom: null,
        source_libelle: "Rubrouck",
        source_url: null,
        fiabilite: "contestée par Rockhill",
      },
    ],
    [
      {
        ordre: 2,
        nom: "Marco Polo",
        type: "personne",
        date_libelle: null,
        debut_annee: 1254,
        fin_annee: 1324,
        role_ligne: "Ambassadeur.",
        membre_de_nom: null,
        source_libelle: "Yule-Cordier",
        source_url: null,
        fiabilite: "incertaine",
      },
    ],
    [
      {
        ordre: 1,
        nom: "Karakorum",
        latitude: 47.2,
        longitude: 102.8,
        geometrie: null,
        situe_dans_nom: "vallée de l'Orkhon",
        source_libelle: "Yule",
        source_url: null,
        fiabilite: null,
      },
    ],
    [],
  );
  assert.equal(modele.actif, true);
  assert.equal(modele.quand[0]?.titre, "Élection de Chinghis");
  assert.equal(libellePeriode(modele.quand[0]?.dateLibelle ?? null, null, null), "1206");
  assert.equal(libellePeriode(null, 1254, 1324), "1254–1324");
  assert.equal(modele.qui[0]?.nom, "Marco Polo");
  assert.equal(modele.ou[0]?.situeDans, "vallée de l'Orkhon");
  assert.equal(lieuxDepuisOu(modele.ou).lieux[0]?.typeGeo, "point");
  const citations = citationsDuModele(modele);
  assert.equal(citations.find((citation) => citation.nom === "Élection de Chinghis")?.fiabilite, "contestée par Rockhill");
  assert.equal(citations.find((citation) => citation.nom === "Fondation de Karakorum")?.fiabilite, null);
  assert.equal(citations.find((citation) => citation.nom === "Marco Polo")?.fiabilite, "incertaine");
  assert.equal(fiabiliteASignaler("établie"), null);
});

test("un Point GeoJSON prime sur des coordonnées vides", () => {
  const modele = assemblerModele(
    [],
    [],
    [
      {
        nom: "Soldaia",
        geometrie: { type: "Point", coordinates: [34.9, 44.8] },
        latitude: null,
        longitude: null,
        source_libelle: null,
        source_url: "https://exemple.test/soldaia",
        fiabilite: "incertaine",
      },
    ],
    [],
  );
  assert.equal(modele.actif, true);
  assert.deepEqual(modele.ou[0]?.geometrie, { type: "Point", coordinates: [34.9, 44.8] });
  assert.equal(citationsDuModele(modele)[0]?.sourceUrl, "https://exemple.test/soldaia");
});

test("la lecture interroge les quatre vues anon", async () => {
  const appels: string[] = [];
  const modele = await lireModeleSimple(episode, async (chemin) => {
    appels.push(chemin);
    if (chemin.includes("v_episode_qui")) {
      return { etat: "ok", lignes: [{ ordre: 1, nom: "Batu", role_ligne: "Khan.", fiabilite: "incertaine" }] };
    }
    return { etat: "ok", lignes: [] };
  });
  assert.equal(modele.actif, true);
  assert.equal(modele.qui[0]?.role, "Khan.");
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_quand")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_qui")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_ou")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_cadrage")), true);
  assert.equal(appels.some((chemin) => chemin.includes("fait_brut")), false);
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_position")), false);
});
