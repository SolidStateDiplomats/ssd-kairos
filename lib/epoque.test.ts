import assert from "node:assert/strict";
import test from "node:test";
import { libelleEpoque, ligneEpoqueRegion } from "./epoque.ts";

test("1201–1300 se nomme XIIIe siècle", () => {
  assert.equal(libelleEpoque(1201, 1300), "XIIIe siècle");
  assert.equal(libelleEpoque(1250, 1280), "XIIIe siècle");
  assert.equal(libelleEpoque(801, 900), "IXe siècle");
});

test("une fin absente va jusqu'à nos jours", () => {
  assert.equal(libelleEpoque(-3000, null), "De 3000 av. J.-C. à nos jours");
  assert.equal(libelleEpoque(1960, null), "De 1960 apr. J.-C. à nos jours");
});

test("un intervalle qui n'est pas un siècle s'écrit de date à date", () => {
  assert.equal(libelleEpoque(-3000, -1250), "De 3000 av. J.-C. à 1250 av. J.-C.");
  assert.equal(libelleEpoque(1150, 1400), "De 1150 apr. J.-C. à 1400 apr. J.-C.");
  assert.equal(libelleEpoque(1200, 1400), "De 1200 apr. J.-C. à 1400 apr. J.-C.");
});

test("deux bornes pile sur des siècles nomment l'étendue", () => {
  assert.equal(libelleEpoque(1101, 1400), "Du XIIe au XIVe siècle");
  assert.equal(libelleEpoque(1101, 1300), "Du XIIe au XIIIe siècle");
  assert.equal(libelleEpoque(1, 300), "Du Ier au IIIe siècle");
  assert.equal(libelleEpoque(-3000, -2001), "Du XXXe au XXIe siècle av. J.-C.");
  assert.equal(libelleEpoque(-1300, -1201), "XIIIe siècle av. J.-C.");
  assert.equal(libelleEpoque(-100, 100), "Du Ier siècle av. J.-C. au Ier siècle apr. J.-C.");
});

test("sans années, pas de libellé ; une seule fin reste datée", () => {
  assert.equal(libelleEpoque(null, null), null);
  assert.equal(libelleEpoque(null, -1250), "Jusqu'en 1250 av. J.-C.");
});

test("l'Égypte et les Mongols composent époque et région", () => {
  assert.equal(
    ligneEpoqueRegion({
      epoqueLibelle: null,
      regionLibelle: "Vallée du Nil",
      debutAnnee: -3000,
      finAnnee: null,
    }),
    "De 3000 av. J.-C. à nos jours · Vallée du Nil",
  );
  assert.equal(
    ligneEpoqueRegion({
      epoqueLibelle: null,
      regionLibelle: "Steppes d'Eurasie",
      debutAnnee: 1201,
      finAnnee: 1300,
    }),
    "XIIIe siècle · Steppes d'Eurasie",
  );
});

test("une région vide n'ajoute pas de point médian", () => {
  assert.equal(
    ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: null, debutAnnee: 1201, finAnnee: 1300 }),
    "XIIIe siècle",
  );
  assert.equal(
    ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: "   ", debutAnnee: 1201, finAnnee: 1300 }),
    "XIIIe siècle",
  );
  assert.equal(ligneEpoqueRegion({ debutAnnee: null, finAnnee: null }), null);
});

test("epoque_libelle prime sur les années, une région seule reste lisible", () => {
  assert.equal(
    ligneEpoqueRegion({
      epoqueLibelle: "Haut Moyen Âge",
      regionLibelle: "Steppes d'Eurasie",
      debutAnnee: 1201,
      finAnnee: 1300,
    }),
    "Haut Moyen Âge · Steppes d'Eurasie",
  );
  assert.equal(
    ligneEpoqueRegion({
      epoqueLibelle: "  ",
      regionLibelle: null,
      debutAnnee: 1201,
      finAnnee: 1300,
    }),
    "XIIIe siècle",
  );
  assert.equal(
    ligneEpoqueRegion({ epoqueLibelle: null, regionLibelle: "Vallée du Nil", debutAnnee: null, finAnnee: null }),
    "Vallée du Nil",
  );
});
