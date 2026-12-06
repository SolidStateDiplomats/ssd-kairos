import assert from "node:assert/strict";
import test from "node:test";
import { grouperLiensCausaux } from "./grouper-liens.ts";
import type { LienCausal } from "./kairos-data.ts";

function lien(partiel: Partial<LienCausal> & Pick<LienCausal, "source" | "cible">): LienCausal {
  return {
    noeudId: "n1",
    sourceFaitId: "s1",
    cibleFaitId: "c1",
    relation: "provoque",
    sourceLibelle: null,
    cibleLibelle: null,
    ordre: 1,
    fictif: false,
    ...partiel,
  };
}

test("une source reliée à trois cibles n'est écrite qu'une fois, les trois liens restent", () => {
  const groupes = grouperLiensCausaux([
    lien({
      source: "Les pierres",
      sourceFaitId: "s",
      sourceLibelle: "Hérodote",
      cible: "La chaussée",
      cibleFaitId: "a",
      ordre: 1,
    }),
    lien({ source: "Les pierres", sourceFaitId: "s", cible: "La pyramide", cibleFaitId: "b", ordre: 2 }),
    lien({ source: "Les pierres", sourceFaitId: "s", cible: "Le canal", cibleFaitId: "c", ordre: 3 }),
  ]);
  assert.equal(groupes.length, 1);
  assert.deepEqual(
    groupes[0]?.faits.map((fait) => fait.enonce),
    ["Les pierres", "La chaussée", "La pyramide", "Le canal"],
  );
  assert.equal(groupes[0]?.paires.length, 3);
  assert.equal(groupes[0]?.faits[0]?.libelleSource, "Hérodote");
});

test("une source ou une conséquence vide est écartée, et le nœud sans lien disparaît", () => {
  const groupes = grouperLiensCausaux([
    lien({ noeudId: "n-vide", source: "Une cause", cible: "   ", cibleFaitId: "vide" }),
    lien({ noeudId: "n-vide", source: "", cible: "Une suite", sourceFaitId: "sans-source" }),
    lien({ noeudId: "n-vide", source: "   ", cible: "   " }),
    lien({ noeudId: "n-reste", source: "Le barrage", cible: "Le limon", ordre: 2 }),
  ]);
  assert.equal(groupes.length, 1);
  assert.equal(groupes[0]?.noeudId, "n-reste");
  assert.deepEqual(
    groupes[0]?.faits.map((fait) => fait.enonce),
    ["Le barrage", "Le limon"],
  );
  assert.equal(groupes[0]?.paires.length, 1);
});

test("le même fait source reste dans chaque nœud, une seule fois dans chacun", () => {
  const source = "Le Country Study écrit que le barrage fut construit en 1964";
  const cibles = ["la Nubie", "le limon", "l'électricité"];
  const liens = ["n28", "n29", "n30"].flatMap((noeudId) =>
    cibles.map((cible, index) =>
      lien({
        noeudId,
        source,
        sourceFaitId: "c1",
        cible,
        cibleFaitId: `t-${noeudId}-${index}`,
        ordre: index,
      }),
    ),
  );
  const groupes = grouperLiensCausaux(liens);
  assert.equal(groupes.length, 3);
  assert.equal(
    groupes.reduce((total, groupe) => total + groupe.paires.length, 0),
    liens.length,
  );
  for (const groupe of groupes) {
    const phrases = groupe.faits.filter((fait) => fait.cle === "c1");
    assert.equal(phrases.length, 1);
    assert.equal(phrases[0]?.enonce, source);
  }
});
