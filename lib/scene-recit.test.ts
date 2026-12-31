import assert from "node:assert/strict";
import test from "node:test";
import { cibleRetourArriere, delaiSelonVitesse, dureeSelonVitesse, macrosDepuis, vitesseSuivante } from "./scene-recit.ts";

test("les causes macro lisent le titre et le texte publiés", () => {
  assert.deepEqual(
    macrosDepuis([
      { titre: "La recherche de l'or", texte: "Les comptoirs s'ouvrent." },
      { titre: "  ", texte: "ignoré" },
      { titre: "Sans texte" },
    ]),
    [
      { titre: "La recherche de l'or", texte: "Les comptoirs s'ouvrent." },
      { titre: "Sans texte", texte: null },
    ],
  );
  assert.deepEqual(macrosDepuis(null), []);
});

test("la vitesse raccourcit le délai et les animations", () => {
  assert.equal(delaiSelonVitesse(10000, 1), 10000);
  assert.equal(delaiSelonVitesse(10000, 2), 5000);
  assert.equal(delaiSelonVitesse(10000, 0.5), 20000);
  assert.equal(dureeSelonVitesse(1.8, 2, false), 0.9);
  assert.equal(dureeSelonVitesse(1.8, 1, true), 0);
  assert.equal(vitesseSuivante(1), 2);
  assert.equal(vitesseSuivante(2), 0.5);
});

test("le retour arrière reprend l'étape après deux secondes, sinon recule", () => {
  assert.deepEqual(cibleRetourArriere(3, 7, 2500), { etape: 3, reprendre: true });
  assert.deepEqual(cibleRetourArriere(3, 7, 800), { etape: 2, reprendre: false });
  assert.deepEqual(cibleRetourArriere(1, 7, 400), { etape: 1, reprendre: true });
});
