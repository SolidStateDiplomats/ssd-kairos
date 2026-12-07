import assert from "node:assert/strict";
import test from "node:test";
import { projeterJours } from "./parution.ts";

const jours = [
  { id: "jour-1", rang: 1, titre: "Le premier jour", resume: "Accroche 1", datePublication: "2026-12-06" },
  { id: "jour-2", rang: 2, titre: "Le second jour", resume: "Accroche 2", datePublication: "2026-12-10" },
];

test("un jour présent dans la vue est ouvert, même si sa date est future", () => {
  const affiches = projeterJours(jours);
  assert.equal(affiches[0].etat, "ouvert");
  assert.equal(affiches[1].etat, "ouvert");
  assert.equal(affiches[1].id, "jour-2");
  assert.equal(affiches[1].titre, "Le second jour");
  assert.equal(affiches[1].resume, "Accroche 2");
});

test("un horaire futur ne cache pas le jour", () => {
  const affiches = projeterJours([
    {
      id: "jour-heure",
      rang: 1,
      titre: "Déjà publié",
      resume: "Accroche",
      datePublication: "2099-01-01",
      publieLe: "2099-01-01T05:00:00.000Z",
    },
  ]);
  assert.equal(affiches[0].etat, "ouvert");
  assert.equal(affiches[0].id, "jour-heure");
  assert.equal(affiches[0].titre, "Déjà publié");
});
