import assert from "node:assert/strict";
import test from "node:test";
import { empriseUtile, modeCarte, saisonDuNil } from "./carte-episode.ts";

test("la saison du Nil se reconnaît à son nom publié, pas à un épisode", () => {
  assert.equal(saisonDuNil("egypte", null), true);
  assert.equal(saisonDuNil("EGYPTE", "Autre"), true);
  assert.equal(saisonDuNil(null, "Égypte"), true);
  assert.equal(saisonDuNil("mongols", "Mongols"), false);
  assert.equal(saisonDuNil(null, null), false);
});

test("sans zone propre, une autre saison n'a pas de carte", () => {
  assert.equal(modeCarte({ saisonNil: false, cadrage: null, aDesLieux: false }), "absente");
  assert.equal(
    modeCarte({ saisonNil: false, cadrage: { repriseSaison: true }, aDesLieux: false }),
    "absente",
  );
});

test("une zone publiée hors du Nil se cadre sur son emprise", () => {
  assert.equal(
    modeCarte({ saisonNil: false, cadrage: { repriseSaison: false }, aDesLieux: false }),
    "emprise",
  );
});

test("la saison du Nil garde son cadrage, même en repli", () => {
  assert.equal(modeCarte({ saisonNil: true, cadrage: { repriseSaison: true }, aDesLieux: false }), "nil");
  assert.equal(modeCarte({ saisonNil: true, cadrage: null, aDesLieux: false }), "absente");
});

test("l'emprise utile ignore le monde et les zones hors cadre", () => {
  const cadre = [90, 40, 120, 55] as const;
  assert.equal(
    empriseUtile([{ ouest: 0, sud: 0, est: 160, nord: 70 }], cadre),
    null,
  );
  assert.deepEqual(
    empriseUtile(
      [
        { ouest: 10, sud: 10, est: 20, nord: 20 },
        { ouest: 100, sud: 42, est: 110, nord: 50 },
      ],
      cadre,
    ),
    [100, 42, 110, 50],
  );
});
