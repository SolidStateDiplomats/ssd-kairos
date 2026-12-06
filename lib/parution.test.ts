import assert from "node:assert/strict";
import test from "node:test";
import { estParu, projeterJours, semaineEstOuverte } from "./parution.ts";

const jours = [
  { id: "jour-1", rang: 1, titre: "Le premier jour", resume: "Accroche 1", datePublication: "2026-12-06" },
  { id: "jour-2", rang: 2, titre: "Le second jour", resume: "Accroche 2", datePublication: "2026-12-10" },
];

test("la semaine Égypte du 6 décembre 2026 est entièrement ouverte", () => {
  assert.equal(semaineEstOuverte({ saison: "egypte", semaine: 1, intitule: "Autre titre" }), true);
  assert.equal(
    semaineEstOuverte({
      saison: "autre",
      semaine: 9,
      questionId: "8f763b99-95f9-437f-ba38-77b1c6868b25",
    }),
    true,
  );
  const maintenant = new Date("2026-12-06T12:00:00+01:00");
  const affiches = projeterJours(jours, { saison: "egypte", semaine: "1", intitule: "Autre titre" }, maintenant);
  assert.equal(affiches[1].etat, "ouvert");
  if (affiches[1].etat === "ouvert") assert.equal(affiches[1].titre, "Le second jour");
});

test("une autre semaine ne révèle ni titre ni accroche avant la date de Paris", () => {
  const maintenant = new Date("2026-12-06T12:00:00+01:00");
  const affiches = projeterJours(jours, { saison: "S2", semaine: 3, intitule: "Une autre question" }, maintenant);
  assert.equal(affiches[0].etat, "ouvert");
  assert.equal(affiches[1].etat, "verrouille");
  assert.deepEqual(Object.keys(affiches[1]).sort(), ["datePublication", "etat", "rang"]);
  if (affiches[1].etat === "verrouille") {
    assert.equal("titre" in affiches[1], false);
    assert.equal("resume" in affiches[1], false);
    assert.equal("id" in affiches[1], false);
  }
});

test("minuit à Paris ouvre le jour calendaire, pas une heure plus tôt", () => {
  assert.equal(estParu("2026-12-07", new Date("2026-12-06T23:30:00Z")), true);
  assert.equal(estParu("2026-12-07", new Date("2026-12-06T22:30:00Z")), false);
  assert.equal(estParu("2026-12-06T23:30:00Z", new Date("2026-12-06T22:30:00Z")), false);
  assert.equal(estParu("2026-12-06T23:30:00Z", new Date("2026-12-06T23:30:00Z")), true);
});
