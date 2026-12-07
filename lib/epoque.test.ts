import assert from "node:assert/strict";
import test from "node:test";
import { ligneEpoqueRegion } from "./epoque.ts";

test("l'Égypte et les Mongols n'affichent que la région tant que l'époque est vide", () => {
  const egypte = { epoqueLibelle: null, regionLibelle: "Vallée du Nil", debutAnnee: -3000, finAnnee: null };
  const mongols = { epoqueLibelle: null, regionLibelle: "Steppes d'Eurasie", debutAnnee: 1201, finAnnee: 1300 };
  assert.equal(ligneEpoqueRegion(egypte), "Vallée du Nil");
  assert.equal(ligneEpoqueRegion(mongols), "Steppes d'Eurasie");
});

test("sans valeur, rien ne s'affiche, pas même un tiret", () => {
  assert.equal(ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: null }), null);
  assert.equal(ligneEpoqueRegion({ epoqueLibelle: "  ", regionLibelle: "   " }), null);
  assert.equal(ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: "" }), null);
  assert.equal(ligneEpoqueRegion({}), null);
  const avecAnnees = { epoqueLibelle: null, regionLibelle: null, debutAnnee: 1201, finAnnee: 1300 };
  assert.equal(ligneEpoqueRegion(avecAnnees), null);
});

test("les deux libellés se joignent, une seule valeur reste seule", () => {
  assert.equal(
    ligneEpoqueRegion({ epoqueLibelle: "Haut Moyen Âge", regionLibelle: "Steppes d'Eurasie" }),
    "Haut Moyen Âge · Steppes d'Eurasie",
  );
  assert.equal(ligneEpoqueRegion({ epoqueLibelle: " XIIIe siècle ", regionLibelle: null }), "XIIIe siècle");
  assert.equal(ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: " Vallée du Nil " }), "Vallée du Nil");
});
