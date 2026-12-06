import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { enonceAffiche } from "./enonces.ts";
import { grouperLiensCausaux } from "./grouper-liens.ts";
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

test("J2, J5 et J7 écrivent chaque fait une fois par nœud", { skip: !reseau }, async () => {
  const accueil = await lireAccueilQuestions();
  assert.equal(accueil.etat, "ok");
  if (accueil.etat !== "ok") return;
  const question = await lireQuestion(accueil.courante.id);
  assert.equal(question.etat, "ok");
  if (question.etat !== "ok") return;
  for (const rang of [2, 5, 7]) {
    const jour = question.elements.find((element) => element.etat === "ouvert" && element.rang === rang);
    assert.ok(jour && jour.etat === "ouvert");
    if (!jour || jour.etat !== "ouvert") return;
    const element = await lireElement(jour.id);
    assert.equal(element.etat, "ouvert");
    if (element.etat !== "ouvert") return;
    const groupes = grouperLiensCausaux(element.liensCausaux);
    assert.equal(
      groupes.reduce((total, groupe) => total + groupe.paires.length, 0),
      element.liensCausaux.length,
    );
    const noeudsParSource = new Map<string, Set<string>>();
    for (const lien of element.liensCausaux) {
      if (!lien.sourceFaitId || !lien.noeudId) continue;
      const noeuds = noeudsParSource.get(lien.sourceFaitId) ?? new Set<string>();
      noeuds.add(lien.noeudId);
      noeudsParSource.set(lien.sourceFaitId, noeuds);
    }
    for (const groupe of groupes) {
      const cles = groupe.faits.map((fait) => fait.cle);
      assert.equal(new Set(cles).size, cles.length);
      for (const fait of groupe.faits) {
        if (!fait.enonce.startsWith("Le Country Study écrit qu")) continue;
        const affiche = enonceAffiche(fait.enonce);
        assert.equal(affiche.startsWith("L'étude de la Bibliothèque du Congrès écrit qu"), true);
        assert.equal(affiche.includes("Le Country Study"), false);
        assert.equal(affiche.slice("L'étude de la Bibliothèque du Congrès".length), fait.enonce.slice("Le Country Study".length));
      }
    }
    for (const [sourceId, noeuds] of noeudsParSource) {
      if (noeuds.size < 2) continue;
      const presents = groupes.filter((groupe) => groupe.faits.some((fait) => fait.cle === sourceId));
      assert.equal(presents.length, noeuds.size);
      for (const groupe of presents) {
        assert.equal(groupe.faits.filter((fait) => fait.cle === sourceId).length, 1);
      }
    }
    if (rang === 7) {
      const titres = element.references.map((reference) => reference.sourceTitre ?? "");
      assert.equal(titres.some((titre) => titre.includes("Egypt: A Country Study")), true);
      assert.equal(titres.some((titre) => titre.includes("Bibliothèque du Congrès")), false);
      const enonces = element.references.flatMap((reference) =>
        [reference.faitEnonce, reference.passage].flatMap((morceau) => (morceau ? [enonceAffiche(morceau, reference.sourceLibelle)] : [])),
      );
      assert.equal(enonces.some((enonce) => enonce.includes("Le Country Study écrit qu")), false);
      assert.equal(enonces.some((enonce) => enonce.includes("Bibliothèque du Congrès")), true);
    }
  }
});
