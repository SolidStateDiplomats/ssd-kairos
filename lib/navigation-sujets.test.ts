import assert from "node:assert/strict";
import test from "node:test";
import { navigationSujets } from "./navigation-sujets.ts";

const SUJETS = [
  { id: "c", titre: "Troisième", rang: 3 },
  { id: "a", titre: "Premier {interp}sujet{/interp}", rang: 1 },
  { id: "b", titre: "Deuxième", rang: 2 },
];

test("le premier sujet n'a pas de précédent", () => {
  const nav = navigationSujets(SUJETS, "a");
  assert.equal(nav.total, 3);
  assert.equal(nav.index, 0);
  assert.equal(nav.precedent, null);
  assert.equal(nav.suivant?.id, "b");
  assert.equal(nav.courant?.titre, "Premier sujet");
});

test("un sujet du milieu a un précédent et un suivant, dans l'ordre du rang", () => {
  const nav = navigationSujets(SUJETS, "b");
  assert.equal(nav.precedent?.id, "a");
  assert.equal(nav.suivant?.id, "c");
  assert.equal(nav.courant?.rang, 2);
});

test("le dernier sujet n'a pas de suivant", () => {
  const nav = navigationSujets(SUJETS, "c");
  assert.equal(nav.suivant, null);
  assert.equal(nav.precedent?.titre, "Deuxième");
  assert.equal(nav.index, 2);
});
