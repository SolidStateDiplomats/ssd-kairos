import assert from "node:assert/strict";
import test from "node:test";
import { placerInfobulle } from "./infobulle-scene.ts";

test("l'infobulle se place au-dessus de l'ancre et reste dans la vue", () => {
  const place = placerInfobulle({
    ancre: { left: 100, top: 200, right: 140, bottom: 220, width: 40, height: 20 },
    taille: { width: 160, height: 40 },
    vue: { width: 400, height: 400 },
  });
  assert.equal(place.top, 148);
  assert.ok(place.left >= 8);
});

test("si le haut manque, l'infobulle passe sous l'ancre sans sortir de l'écran", () => {
  const place = placerInfobulle({
    ancre: { left: 10, top: 8, right: 40, bottom: 28, width: 30, height: 20 },
    taille: { width: 200, height: 50 },
    vue: { width: 220, height: 180 },
    curseur: { x: 20, y: 16 },
  });
  assert.ok(place.top >= 8);
  assert.ok(place.left >= 8);
  assert.ok(place.left + 200 <= 220);
});

test("l'infobulle reste hors des panneaux ouverts", () => {
  const place = placerInfobulle({
    ancre: { left: 20, top: 200, right: 40, bottom: 220, width: 20, height: 20 },
    taille: { width: 280, height: 80 },
    vue: { width: 800, height: 600 },
    bornes: { gauche: 400, droite: 0, haut: 0, bas: 0 },
  });
  assert.ok(place.left >= 408);
  assert.ok(place.left + 280 <= 792);
});
