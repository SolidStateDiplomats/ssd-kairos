import assert from "node:assert/strict";
import test from "node:test";
import { FRAICHEUR_FICHES } from "./fraicheur-fiches.ts";

test("les fiches restent périmées après 5 min, se rafraîchissent à 1 h et expirent à 1 jour", () => {
  assert.deepEqual(FRAICHEUR_FICHES, { stale: 300, revalidate: 3600, expire: 86400 });
});
