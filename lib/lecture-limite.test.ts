import assert from "node:assert/strict";
import test from "node:test";
import {
  avecLimiteLecture,
  budgetRestantMs,
  delaiRelanceMs,
  LECTURES_SIMULTANEES_MAX,
  lecturesActives,
  peutRelancer,
} from "./lecture-limite.ts";

test("le backoff grandit et reste dans la base plus un quart d'aléa", () => {
  assert.equal(delaiRelanceMs(0, 0), 400);
  assert.equal(delaiRelanceMs(1, 0), 1200);
  assert.equal(delaiRelanceMs(2, 0), 3000);
  assert.equal(delaiRelanceMs(0, 1), 500);
  assert.ok(delaiRelanceMs(1, 1) > delaiRelanceMs(0, 1));
});

test("une relance s'arrête quand le budget du rendu est dépassé", () => {
  assert.equal(peutRelancer(0, 400, 1000, 12_000), true);
  assert.equal(peutRelancer(0, 400, 11_800, 12_000), false);
  assert.equal(budgetRestantMs(1000, 1500, 12_000), 11_500);
});

test("le sémaphore ne laisse pas plus de quatre lectures à la fois", async () => {
  let pic = 0;
  const travaux = Array.from({ length: 10 }, () =>
    avecLimiteLecture(async () => {
      pic = Math.max(pic, lecturesActives());
      await new Promise((resoudre) => setTimeout(resoudre, 20));
      return lecturesActives();
    }),
  );
  await Promise.all(travaux);
  assert.equal(pic <= LECTURES_SIMULTANEES_MAX, true);
  assert.equal(lecturesActives(), 0);
});

test("un créneau libéré passe au suivant sans laisser entrer une lecture de plus", async () => {
  let pic = 0;
  const lancer = () =>
    avecLimiteLecture(async () => {
      pic = Math.max(pic, lecturesActives());
      await new Promise((resoudre) => setTimeout(resoudre, 15));
    });
  const premiers = Array.from({ length: LECTURES_SIMULTANEES_MAX }, () => lancer());
  await new Promise((resoudre) => setTimeout(resoudre, 5));
  const suivants = Array.from({ length: 6 }, () => lancer());
  await Promise.all([...premiers, ...suivants]);
  assert.equal(pic <= LECTURES_SIMULTANEES_MAX, true);
  assert.equal(lecturesActives(), 0);
});
