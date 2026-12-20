import assert from "node:assert/strict";
import test from "node:test";
import { filtrerRecherche, texteRecherche, type IndexRecherche } from "./recherche.ts";

const INDEX: IndexRecherche = {
  themes: [{ id: "t1", genre: "theme", titre: "L'empire mongol", href: "/themes/t1", detail: null, texte: texteRecherche("L'empire mongol") }],
  sujets: [{ id: "s1", genre: "sujet", titre: "Karakorum", href: "/sujets/s1", detail: "L'empire mongol", texte: texteRecherche("Karakorum", "L'empire mongol") }],
  entites: [
    {
      id: "e1",
      genre: "entite",
      titre: "Constantinople",
      href: "/entites/e1",
      detail: "Byzantion",
      texte: texteRecherche("Constantinople", "Byzantion", "Istanbul"),
    },
  ],
  evenements: [
    { id: "v1", genre: "evenement", titre: "Prise de Bagdad", href: "/evenements/v1", detail: "1258", texte: texteRecherche("Prise de Bagdad") },
  ],
};

test("la recherche groupe les résultats et lit un nom ancien sans accent", () => {
  const groupes = filtrerRecherche(INDEX, "byzantion");
  assert.equal(groupes.length, 1);
  assert.equal(groupes[0]?.titre, "Entités");
  assert.equal(groupes[0]?.entrees[0]?.href, "/entites/e1");
  assert.equal(filtrerRecherche(INDEX, "mongol")[0]?.titre, "Thèmes");
  assert.equal(filtrerRecherche(INDEX, "b").length, 0);
});
