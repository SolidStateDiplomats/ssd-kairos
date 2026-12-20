import assert from "node:assert/strict";
import test from "node:test";
import { htmlApercuCarte, libellePoint } from "./carte-apercu.ts";

test("le type du point reprend le sous-type quand il est connu", () => {
  assert.equal(libellePoint({ genre: "evenement" }), "Événement");
  assert.equal(libellePoint({ genre: "entite", sousType: "lieu" }), "Lieu");
  assert.equal(libellePoint({ genre: "entite", sousType: "institution" }), "Organisation");
  assert.equal(libellePoint({ genre: "entite" }), "Entité");
});

test("l'aperçu montre le nom, le type, la date et le lien vers la fiche", () => {
  const html = htmlApercuCarte({
    geojson: null,
    titre: "Karakorum",
    href: "/entites/abc",
    cle: true,
    genre: "entite",
    sousType: "lieu",
    date: "1235",
    resume: "Capitale de l'empire.",
  });
  assert.match(html, /Karakorum/);
  assert.match(html, /Lieu/);
  assert.match(html, /1235/);
  assert.match(html, /Capitale de l'empire/);
  assert.match(html, /href="\/entites\/abc"/);
  assert.match(html, /Voir la fiche/);
  assert.equal(html.includes("{interp}"), false);
});

test("sans fiche, l'aperçu n'invente pas de lien", () => {
  const html = htmlApercuCarte({
    geojson: null,
    titre: "Région",
    href: null,
    cle: true,
    genre: "entite",
  });
  assert.equal(html.includes("Voir la fiche"), false);
});
