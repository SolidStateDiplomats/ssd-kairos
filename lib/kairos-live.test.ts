import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lireAccueilQuestions, lireElement, lireQuestion } from "./kairos-data.ts";

function chargerEnvLocal() {
  try {
    const texte = readFileSync(".env.local", "utf8");
    for (const ligne of texte.split("\n")) {
      const correspondance = /^([A-Z0-9_]+)=(.*)$/.exec(ligne.trim());
      if (correspondance && !process.env[correspondance[1]]) process.env[correspondance[1]] = correspondance[2];
    }
  } catch {
    // Pas de secret local : le test réseau est ignoré.
  }
}

chargerEnvLocal();

const reseau = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

test("les vues publiées alimentent l'accueil, la question et un élément", { skip: !reseau }, async () => {
  const accueil = await lireAccueilQuestions();
  assert.equal(accueil.etat, "ok");
  if (accueil.etat !== "ok") return;
  assert.ok(accueil.courante.intitule.length > 0);
  assert.equal(accueil.courante.illustrationGeneree, true);
  assert.match(accueil.courante.illustrationUrl ?? "", /^https:\/\//);
  assert.ok((accueil.courante.accroche ?? "").length > 0);
  const image = await fetch(accueil.courante.illustrationUrl ?? "");
  assert.equal(image.status, 200);

  const question = await lireQuestion(accueil.courante.id);
  assert.equal(question.etat, "ok");
  if (question.etat !== "ok") return;
  assert.equal(typeof question.presentation, "string");
  assert.ok((question.presentation ?? "").length > 0);
  assert.ok(question.elements.length >= 1);
  const ouvert = question.elements.find((element) => element.etat === "ouvert");
  assert.ok(ouvert);
  if (!ouvert || ouvert.etat !== "ouvert") return;

  const element = await lireElement(ouvert.id);
  assert.equal(element.etat, "ouvert");
  if (element.etat !== "ouvert") return;
  assert.ok(element.jalons.length > 0);
  assert.ok(element.phrases.length > 0);
  assert.equal(element.jalons.some((jalon) => jalon.fictif), false);
  assert.equal(element.noeuds.some((noeud) => noeud.fictif), false);
  assert.equal(element.liensCausaux.some((lien) => lien.fictif), false);
  assert.equal(element.civilisations.some((civilisation) => civilisation.fictif), false);
  assert.equal(element.noeuds.every((noeud) => noeud.couche === "quand" || noeud.couche === "ou" || noeud.couche === "pourquoi" || noeud.couche === "qui"), true);
  assert.ok(element.corps.length > 0);
});
