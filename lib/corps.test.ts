import assert from "node:assert/strict";
import test from "node:test";
import { filtrerCorps } from "./corps.ts";

test("l'en-tête qui répète le titre et la mention Kairos est retiré", () => {
  const corps = `# Le fleuve qui fit un État

*Kairos — Saison Égypte, semaine 1 · Sommet · publié*

Monte à bord.`;
  assert.equal(filtrerCorps(corps, "Le fleuve qui fit un État"), "Monte à bord.");
});

test("la ligne Élément du jour est retirée, pas une reprise plus loin", () => {
  const corps = `# Élément du jour 1/7 — Un roi sur l'ardoise

*Kairos — Saison Égypte, semaine 1 · Le fleuve qui fit un État · publié*

**Accroche**

Le titre Un roi sur l'ardoise revient dans le récit.`;
  const filtre = filtrerCorps(corps, "Un roi sur l'ardoise");
  assert.equal(filtre.startsWith("**Accroche**"), true);
  assert.equal(filtre.includes("Élément du jour"), false);
  assert.equal(filtre.includes("revient dans le récit"), true);
});

test("un corps sans en-tête n'est pas modifié", () => {
  assert.equal(filtrerCorps("Le fait commence ici.", "Autre titre"), "Le fait commence ici.");
});
