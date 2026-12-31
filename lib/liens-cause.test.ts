import assert from "node:assert/strict";
import test from "node:test";
import {
  causesEtConsequences,
  completerCoordonnees,
  courbeBezier,
  disposerReseau,
  placerReseauLibelle,
  placerReseauVertical,
  titreNoeudCourt,
  lienDessinable,
  lienHorsTheme,
  liensCauseDepuis,
  liensDuSujet,
  mentionThemeLien,
  pointeFleche,
  styleLien,
  texteInfobulle,
} from "./liens-cause.ts";

const lignes = [
  {
    lien_id: "l1",
    type: "declencheur",
    phrase: "L'attentat pousse Vienne à l'ultimatum.",
    source_id: "sarajevo",
    source_titre: "Attentat de Sarajevo",
    source_annee: 1914,
    source_lat: 43.85,
    source_lon: 18.41,
    source_theme_ids: ["guerres"],
    source_sujet_ids: ["s1"],
    cible_id: "ultimatum",
    cible_titre: "Ultimatum austro-hongrois",
    cible_annee: 1914,
    cible_lat: 48.2,
    cible_lon: 16.37,
    cible_theme_ids: ["guerres"],
    cible_sujet_ids: ["s1"],
  },
  {
    lien_id: "l2",
    type: "contexte_favorable",
    phrase: "Agadir aggrave les tensions.",
    source_id: "agadir",
    source_titre: "Crise d'Agadir",
    source_annee: 1911,
    source_lat: null,
    source_lon: null,
    source_theme_ids: ["autre"],
    source_sujet_ids: ["sx"],
    cible_id: "sarajevo",
    cible_titre: "Attentat de Sarajevo",
    cible_annee: 1914,
    cible_lat: 43.85,
    cible_lon: 18.41,
    cible_theme_ids: ["guerres"],
    cible_sujet_ids: ["s1"],
  },
  {
    lien_id: "l3",
    type: "inconnu",
    source_id: "a",
    cible_id: "b",
    source_titre: "A",
    cible_titre: "B",
  },
];

test("les liens du sujet se lisent, se stylent et distinguent l'autre thème", () => {
  const liens = liensCauseDepuis(lignes);
  assert.equal(liens.length, 2);
  assert.equal(styleLien("declencheur").epaisseur > styleLien("contexte_favorable").epaisseur, true);
  assert.equal(styleLien("contexte_favorable").pointille, "7 6");
  const sujet = liensDuSujet(liens, "s1");
  assert.equal(sujet.length, 2);
  assert.equal(lienHorsTheme(sujet[0]!, "guerres"), false);
  assert.equal(lienHorsTheme(sujet[1]!, "guerres"), true);
  assert.equal(
    mentionThemeLien(sujet[1]!, "guerres", { autre: "Partage de l'Afrique" }),
    "Lien venant du thème Partage de l'Afrique",
  );
  assert.equal(mentionThemeLien(sujet[0]!, "guerres", { guerres: "Deux guerres" }), null);
  assert.match(texteInfobulle(sujet[1]!, "guerres", { autre: "Partage de l'Afrique" }), /Lien venant du thème Partage de l'Afrique/);
  assert.doesNotMatch(texteInfobulle(sujet[1]!, "guerres", { autre: "Partage de l'Afrique" }), /autre thème/);
  assert.match(texteInfobulle(sujet[0]!, "guerres"), /Attentat de Sarajevo \(1914\) → Ultimatum/);
});

test("un lien sortant nomme le premier thème différent du thème affiché", () => {
  const liens = liensCauseDepuis([
    {
      ...lignes[0],
      lien_id: "l4",
      source_theme_ids: ["guerres"],
      cible_theme_ids: ["afrique", "asie"],
    },
  ]);
  assert.equal(
    mentionThemeLien(liens[0]!, "guerres", { afrique: "Afrique", asie: "Asie" }),
    "Lien vers le thème Afrique",
  );
});

test("une coordonnée manquante se complète, sinon le lien reste hors carte", () => {
  const liens = liensCauseDepuis(lignes);
  assert.equal(lienDessinable(liens[1]!), false);
  const completes = completerCoordonnees(liens, new Map([["agadir", { latitude: 30.4, longitude: -9.6 }]]));
  assert.equal(lienDessinable(completes[1]!), true);
});

test("la courbe part de la source, arrive à la cible, et la pointe suit l'arrivée", () => {
  const courbe = courbeBezier({ x: 0, y: 0 }, { x: 100, y: 0 }, 12);
  assert.deepEqual(courbe[0], { x: 0, y: 0 });
  assert.equal(Math.round(courbe[courbe.length - 1]!.x), 100);
  assert.ok(Math.abs(courbe[9]!.y) > 1);
  const pointe = pointeFleche(courbe, 8);
  assert.equal(pointe.length, 3);
  assert.equal(Math.round(pointe[0]!.x), 100);
});

test("le mini-réseau place les nœuds par année et sépare causes et conséquences", () => {
  const liens = liensCauseDepuis(lignes);
  const reseau = disposerReseau(liens);
  const agadir = reseau.noeuds.find((noeud) => noeud.id === "agadir");
  const ultimatum = reseau.noeuds.find((noeud) => noeud.id === "ultimatum");
  assert.ok(agadir && ultimatum && agadir.x < ultimatum.x);
  const memeAnnee = reseau.noeuds.filter((noeud) => noeud.annee === 1914);
  assert.equal(new Set(memeAnnee.map((noeud) => noeud.y)).size, memeAnnee.length);
  const listes = causesEtConsequences(liens, "s1");
  assert.deepEqual(
    listes.causes.map((lien) => lien.id),
    ["l1", "l2"],
  );
  assert.deepEqual(
    listes.consequences.map((lien) => lien.id),
    ["l1"],
  );
});

test("le libellé d'un nœud garde le titre entier et le réseau tient dans la largeur donnée", () => {
  assert.equal(titreNoeudCourt("Attentat de Sarajevo"), "Attentat de Sarajevo");
  assert.equal(titreNoeudCourt("Ultimatum austro-hongrois"), "Ultimatum austro-hong…");
  const liens = liensCauseDepuis(lignes);
  const place = placerReseauLibelle(disposerReseau(liens).noeuds);
  const agadir = place.noeuds.find((noeud) => noeud.id === "agadir");
  const sarajevo = place.noeuds.find((noeud) => noeud.id === "sarajevo");
  assert.ok(agadir && sarajevo && agadir.x < sarajevo.x);
  const memeAnnee = place.noeuds.filter((noeud) => noeud.annee === 1914);
  const ys = memeAnnee.map((noeud) => noeud.y).sort((a, b) => a - b);
  assert.ok(ys.length >= 2 && ys[1]! - ys[0]! >= 70);
  const serre = placerReseauLibelle(disposerReseau(liens).noeuds, 280);
  assert.ok(serre.largeur <= 280);
  assert.ok(serre.noeuds.every((noeud) => noeud.x >= 0 && noeud.x <= serre.largeur));
  const vertical = placerReseauVertical(disposerReseau(liens).noeuds);
  assert.ok(vertical.noeuds.every((noeud, index, liste) => index === 0 || noeud.y > liste[index - 1]!.y));
  assert.equal(new Set(vertical.noeuds.map((noeud) => noeud.x)).size, 1);
});
