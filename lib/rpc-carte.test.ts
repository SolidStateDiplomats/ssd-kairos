import assert from "node:assert/strict";
import test from "node:test";
import { doitRelancerCouche, refusSignatureLegere } from "./donnees.ts";

test("p_leger refusé par PostgREST déclenche un second appel sans le paramètre", () => {
  assert.equal(refusSignatureLegere(404, "PGRST202"), true);
  assert.equal(refusSignatureLegere(400, null), true);
  assert.equal(refusSignatureLegere(500, null), false);
  assert.equal(refusSignatureLegere(200, null), false);
});

test("une couche en erreur n'est relancée qu'une fois", () => {
  assert.equal(doitRelancerCouche(500, false), true);
  assert.equal(doitRelancerCouche(500, true), false);
  assert.equal(doitRelancerCouche(404, false), false);
});
