import assert from "node:assert/strict";
import test from "node:test";
import { estParu, projeterJours, semaineEstOuverte, texteJourSuivant } from "./parution.ts";

const jours = [
  { id: "jour-1", rang: 1, titre: "Le premier jour", resume: "Accroche 1", datePublication: "2026-12-06" },
  { id: "jour-2", rang: 2, titre: "Le second jour", resume: "Accroche 2", datePublication: "2026-12-10" },
];

test("une semaine ouverte ne révèle pas un jour dont la date n'est pas passée", () => {
  assert.equal(semaineEstOuverte({ saison: "egypte", semaine: 1, intitule: "Autre titre" }), true);
  const maintenant = new Date("2026-12-06T12:00:00+01:00");
  const affiches = projeterJours(jours, { saison: "egypte", semaine: "1", intitule: "Autre titre" }, maintenant);
  assert.equal(affiches[0].etat, "ouvert");
  assert.equal(affiches[1].etat, "verrouille");
  assert.equal("id" in affiches[1], false);
});

test("un horaire publie_le futur cache le jour même si la date calendaire est atteinte", () => {
  const maintenant = new Date("2026-12-07T04:30:00Z");
  const affiches = projeterJours(
    [
      {
        id: "jour-heure",
        rang: 1,
        titre: "Pas encore",
        resume: "Accroche",
        datePublication: "2026-12-07",
        publieLe: "2026-12-07T05:00:00.000Z",
      },
    ],
    {},
    maintenant,
  );
  assert.equal(affiches[0].etat, "verrouille");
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

test("la mention suit prochaine_publication à Luxembourg, et reste vide si elle est nulle", () => {
  const maintenant = new Date("2026-12-07T04:30:00+01:00");
  assert.equal(texteJourSuivant(null, maintenant), null);
  assert.equal(texteJourSuivant("2026-12-07T05:00:00.000Z", maintenant), "Jour suivant aujourd’hui à 6h");
  assert.equal(texteJourSuivant("2026-12-08T05:00:00.000Z", maintenant), "Jour suivant demain à 6h");
  assert.equal(texteJourSuivant("2026-12-06T05:00:00.000Z", maintenant), null);
});

test("minuit à Paris ouvre le jour calendaire, pas une heure plus tôt", () => {
  assert.equal(estParu("2026-12-07", new Date("2026-12-06T23:30:00Z")), true);
  assert.equal(estParu("2026-12-07", new Date("2026-12-06T22:30:00Z")), false);
  assert.equal(estParu("2026-12-06T23:30:00Z", new Date("2026-12-06T22:30:00Z")), false);
  assert.equal(estParu("2026-12-06T23:30:00Z", new Date("2026-12-06T23:30:00Z")), true);
});
