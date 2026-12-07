import assert from "node:assert/strict";
import test from "node:test";
import {
  assemblerCorpus,
  filtrerConnexions,
  filtrerEntites,
  filtrerEvenements,
  libelleConnexion,
  lireCorpusThemes,
} from "./themes.ts";

const egypte = { id: "egypte", intitule: "Le fleuve qui fit un État", saisonNom: "Égypte", semaine: 1, nbEntites: 2, nbEvenements: 1, nbConnexions: 1 };
const mongols = { id: "mongols", intitule: "Comment des cavaliers ont-ils relié l'Eurasie ?", saisonNom: "Mongols", semaine: 1, nbEntites: 1, nbEvenements: 0, nbConnexions: 0 };

test("une entité dans deux thèmes ne fait qu'une ligne, triée par thème puis année puis nom", () => {
  const corpus = assemblerCorpus(
    [
      { theme_id: "mongols", intitule: mongols.intitule, saison_nom: "Mongols", semaine: 1 },
      { theme_id: "egypte", intitule: egypte.intitule, saison_nom: "Égypte", semaine: 1 },
    ],
    [
      { theme_id: "egypte", entite_id: "nil", nom: "Nil", type: "lieu", debut_annee: -3000, fin_annee: -2500, fiabilite: "incertaine" },
      { theme_id: "mongols", entite_id: "nil", nom: "Nil", type: "lieu", debut_annee: -3000, role_ligne: "Fleuve cité." },
      { theme_id: "mongols", entite_id: "batu", nom: "Batu", type: "personne", debut_annee: 1200, fin_annee: 1255 },
      { theme_id: "egypte", entite_id: "kheops", nom: "Khéops", type: "personne", debut_annee: -2600, fin_annee: -2560 },
    ],
    [],
    [],
  );
  assert.equal(corpus.entites.length, 3);
  assert.deepEqual(
    corpus.entites.find((entite) => entite.id === "nil")?.themes.map((theme) => theme.id),
    ["egypte", "mongols"],
  );
  const ordre = filtrerEntites(corpus.entites, corpus.themes, {
    theme: null,
    type: null,
    debut: null,
    fin: null,
    fiabilite: null,
    q: null,
    entite: null,
  }).map((entite) => entite.nom);
  assert.deepEqual(ordre, ["Nil", "Batu", "Khéops"]);
  const lieux = filtrerEntites(corpus.entites, corpus.themes, {
    theme: "egypte",
    type: "lieu",
    debut: -2560,
    fin: -2560,
    fiabilite: "incertaine",
    q: "nil",
    entite: null,
  });
  assert.deepEqual(lieux.map((entite) => entite.nom), ["Nil"]);
  assert.equal(
    filtrerEntites(corpus.entites, corpus.themes, {
      theme: null,
      type: null,
      debut: 1900,
      fin: 2000,
      fiabilite: null,
      q: null,
      entite: null,
    }).length,
    0,
  );
});

test("les événements se filtrent par entité liée, les connexions par type", () => {
  const themes = [egypte, mongols];
  const evenements = filtrerEvenements(
    [
      {
        id: "yam",
        titre: "La poste du yam",
        dateLibelle: "1234",
        debutAnnee: 1234,
        finAnnee: 1234,
        lieuId: null,
        lieuNom: "Karakorum",
        sourceLibelle: "Polo",
        sourceUrl: "https://exemple.test/polo",
        fiabilite: "incertaine",
        entites: [{ id: "polo", nom: "Marco Polo", type: "personne", role: "temoin" }],
        description: "Les relais de chevaux rapprochent l'empire.",
        dimensions: ["politique"],
        dimensionPrincipale: "politique",
        themes: [mongols],
      },
    ],
    themes,
    {
      theme: "mongols",
      debut: null,
      fin: null,
      q: "relais",
      fiabilite: null,
      entite: "polo",
      evenement: null,
      connexion: null,
      dimensions: ["militaire", "politique"],
    },
  );
  assert.equal(evenements.length, 1);
  const connexions = filtrerConnexions(
    [
      {
        id: "c1",
        type: "succede_a",
        deId: "a",
        deNom: "Okkodai",
        versId: "b",
        versNom: "Chinghis",
        sourceLibelle: "Yule",
        fiabilite: "contestee",
        themes: [mongols],
      },
    ],
    themes,
    { theme: "mongols", connexion: "succede_a", entite: "a" },
  );
  assert.equal(connexions.length, 1);
  assert.equal(libelleConnexion("succede_a"), "succède à");
  assert.equal(libelleConnexion("situe_dans"), "situé dans");
  assert.equal(
    filtrerConnexions(connexions, themes, { theme: null, connexion: "membre_de", entite: null }).length,
    0,
  );
});

test("la lecture interroge les quatre vues du thème", async () => {
  const appels: string[] = [];
  const corpus = await lireCorpusThemes(async (chemin) => {
    appels.push(chemin);
    return { etat: "ok", lignes: [] };
  });
  assert.equal(corpus.entites.length, 0);
  assert.equal(appels.some((chemin) => chemin.includes("v_theme?")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_theme_entite")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_theme_evenement")), true);
  assert.equal(appels.some((chemin) => chemin.includes("v_theme_connexion")), true);
});
