import assert from "node:assert/strict";
import test from "node:test";
import { libelleEpoque, paragraphe, requeteEntites, requeteEvenements, typeGeometrie } from "./fiches.ts";

test("l'époque publiée prime, sinon les années", () => {
  assert.equal(libelleEpoque("XIIIe siècle", 1200, 1300), "XIIIe siècle");
  assert.equal(libelleEpoque(null, -2560, -2500), "2560 av. J.-C. – 2500 av. J.-C.");
  assert.equal(libelleEpoque(null, 1235, 1235), "1235");
  assert.equal(libelleEpoque(null, null, null), null);
});

test("le texte se découpe en paragraphes", () => {
  assert.deepEqual(paragraphe("Un.\n\nDeux."), ["Un.", "Deux."]);
  assert.deepEqual(paragraphe("  "), []);
});

test("le GeoJSON distingue le point, le chemin et la région", () => {
  assert.equal(typeGeometrie({ type: "Point", coordinates: [0, 0] }), "point");
  assert.equal(typeGeometrie({ type: "LineString", coordinates: [] }), "chemin");
  assert.equal(typeGeometrie({ type: "MultiPolygon", coordinates: [] }), "region");
  assert.equal(typeGeometrie(null), null);
});

test("les filtres de liste deviennent les paramètres PostgREST", () => {
  const entites = requeteEntites({
    theme: "8f763b99-95f9-437f-ba38-77b1c6868b25",
    tags: ["militaire", "politique"],
    principal: null,
    types: ["personne", "lieu"],
    de: 1200,
    a: 1300,
    fiabilite: "sure",
    q: "gengis",
    page: 2,
  });
  assert.match(entites, /v_entite_fiche/);
  assert.match(entites, /theme_ids=cs\.\{8f763b99-95f9-437f-ba38-77b1c6868b25\}/);
  assert.match(entites, /dimensions=ov\.\{militaire,politique\}/);
  assert.match(entites, /type=in\.\(personne,lieu\)/);
  assert.match(entites, /fin_annee\.gte\.1200/);
  assert.match(entites, /debut_annee=lte\.1300/);
  assert.match(entites, /fiabilite=eq\.sure/);
  assert.match(entites, /titre\.ilike\.\*gengis\*/);
  assert.match(entites, /description_courte\.ilike\.\*gengis\*/);
  assert.match(entites, /offset=50/);
  const evenements = requeteEvenements({
    theme: null,
    tags: ["religieuse"],
    principal: "religieuse",
    de: null,
    a: null,
    fiabilite: null,
    q: null,
    page: 1,
  });
  assert.match(evenements, /v_evenement_fiche/);
  assert.match(evenements, /dimensions=ov\.\{religieuse\}/);
  assert.match(evenements, /dimension_principale=eq\.religieuse/);
  assert.match(evenements, /order=debut_annee\.asc\.nullslast/);
});
