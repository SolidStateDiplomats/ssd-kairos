import assert from "node:assert/strict";
import test from "node:test";
import {
  DELAIS_REESSAI_COUCHE_MS,
  ESSAIS_COUCHE_MAX,
  RELANCES_COUCHE_MAX,
  delaiAvantEssai,
  doitRelancerCouche,
  refusSignatureLegere,
} from "./donnees.ts";

test("p_leger refusé par PostgREST déclenche un second appel sans le paramètre", () => {
  assert.equal(refusSignatureLegere(404, "PGRST202"), true);
  assert.equal(refusSignatureLegere(400, null), true);
  assert.equal(refusSignatureLegere(500, null), false);
  assert.equal(refusSignatureLegere(200, null), false);
});

test("trois relances au plus, espacées de 1 s, 2 s puis 4 s", () => {
  assert.equal(RELANCES_COUCHE_MAX, 3);
  assert.equal(ESSAIS_COUCHE_MAX, 4);
  assert.deepEqual([...DELAIS_REESSAI_COUCHE_MS], [1000, 2000, 4000]);
  assert.deepEqual(
    Array.from({ length: ESSAIS_COUCHE_MAX }, (_, essai) => delaiAvantEssai(essai)),
    [0, 1000, 2000, 4000],
  );
  assert.equal(doitRelancerCouche(500, 1), true);
  assert.equal(doitRelancerCouche(500, 3), true);
  assert.equal(doitRelancerCouche(500, 4), false);
  assert.equal(doitRelancerCouche(0, 1), true);
  assert.equal(doitRelancerCouche(404, 1), false);
});
