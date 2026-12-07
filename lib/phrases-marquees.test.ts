import assert from "node:assert/strict";
import test from "node:test";
import {
  decouperPhrases,
  lireMarquesEpisode,
  marquesDepuis,
  naturesTrouvees,
} from "./phrases-marquees.ts";

test("une phrase marquée reçoit son icône, une phrase absente reste un fait", () => {
  const marques = marquesDepuis([
    { phrase: "  Ceci est une lecture.  ", nature: "interpretation" },
    { phrase: "La date n'est pas dans la source.", nature: "non_sourcee" },
    { phrase: "Le fait reste nu.", nature: "fait" },
    { phrase: "nature inconnue", nature: "hypothèse" },
  ]);
  assert.equal(marques.size, 2);
  const segments = decouperPhrases(
    "Le fait reste nu. Ceci est une lecture. Puis la suite.",
    marques,
  );
  assert.deepEqual(
    segments.map((segment) => segment.nature),
    [null, "interpretation", null],
  );
  assert.equal(segments[1]?.texte, "Ceci est une lecture.");
  assert.deepEqual(naturesTrouvees(["rien à voir ici"], marques), []);
  assert.deepEqual(
    naturesTrouvees(["La date n'est pas dans la source. Ceci est une lecture."], marques),
    ["interpretation", "non_sourcee"],
  );
});

test("une phrase marquée absente de la page est ignorée", () => {
  const marques = marquesDepuis([{ phrase: "Phrase qui n'est pas écrite.", nature: "interpretation" }]);
  assert.deepEqual(decouperPhrases("Un autre récit.", marques), [{ texte: "Un autre récit.", nature: null }]);
});

test("les marques viennent des deux vues, la phrase d'épisode l'emporte", async () => {
  const appels: string[] = [];
  const marques = await lireMarquesEpisode("dfed98e5-4598-4659-9934-877e6ca9581a", async (chemin) => {
    appels.push(chemin);
    if (chemin.includes("v_episode_phrases")) {
      return {
        etat: "ok",
        lignes: [{ phrase: "La poste court jour et nuit.", nature: "interpretation" }],
      };
    }
    return {
      etat: "ok",
      lignes: [
        {
          phrases_nature: [
            { phrase: "La poste court jour et nuit.", nature: "non_sourcee" },
            { phrase: "Le nombre de chevaux n'est pas dit.", nature: "non_sourcee" },
          ],
        },
      ],
    };
  });
  assert.equal(appels.some((chemin) => chemin.includes("v_episode_phrases")), true);
  assert.equal(appels.some((chemin) => chemin.includes("phrases_nature")), true);
  const index = new Map(marques.map((marque) => [marque.phrase, marque.nature]));
  assert.equal(index.get("La poste court jour et nuit."), "interpretation");
  assert.equal(index.get("Le nombre de chevaux n'est pas dit."), "non_sourcee");
});
