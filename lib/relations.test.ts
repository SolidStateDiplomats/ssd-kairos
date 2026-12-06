import assert from "node:assert/strict";
import test from "node:test";
import { libelleRelation, verbeLiaison } from "./relations.ts";

test("les relations connues deviennent une liaison en français", () => {
  assert.equal(libelleRelation("conditionne"), "ce qui permet que");
  assert.equal(libelleRelation("permet"), "ce qui permet que");
  assert.equal(libelleRelation("provoque"), "ce qui entraîne");
  assert.equal(libelleRelation("entraine"), "ce qui entraîne");
  assert.equal(libelleRelation("entraîne"), "ce qui entraîne");
  assert.equal(libelleRelation("cause"), "ce qui entraîne");
  assert.equal(libelleRelation("Cause"), "ce qui entraîne");
});

test("une relation inverse se lit à cause de", () => {
  assert.equal(libelleRelation("provoque_par"), "à cause de");
  assert.equal(libelleRelation("est cause par"), "à cause de");
  assert.equal(libelleRelation("inverse"), "à cause de");
});

test("la flèche porte le verbe, pas une phrase numérotée", () => {
  assert.equal(verbeLiaison("permet"), "permet");
  assert.equal(verbeLiaison("conditionne"), "permet");
  assert.equal(verbeLiaison("provoque"), "entraîne");
  assert.equal(verbeLiaison("cause"), "entraîne");
  assert.equal(verbeLiaison("provoque_par"), "à cause de");
  assert.equal(verbeLiaison("montre"), null);
  assert.equal(verbeLiaison(null), null);
});

test("un type inconnu n'invente pas de mot technique", () => {
  assert.equal(libelleRelation("montre"), null);
  assert.equal(libelleRelation("autre_chose"), null);
  assert.equal(libelleRelation(null), null);
  assert.equal(libelleRelation("  "), null);
});
