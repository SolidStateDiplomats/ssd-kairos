import assert from "node:assert/strict";
import test from "node:test";
import { filtrerCorps, retirerBlocSources, separerAttribution } from "./corps.ts";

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

test("le paragraphe d'attribution en italique quitte le récit", () => {
  const corps = `Le récit reste en place.

*Attribution : une bibliothèque, licence CC BY-SA (https://example.invalid/licence).*

Une phrase plus loin.`;
  const separe = separerAttribution(corps);
  assert.equal(separe.recit.includes("Le récit reste"), true);
  assert.equal(separe.recit.includes("Une phrase plus loin"), true);
  assert.equal(separe.recit.includes("Attribution"), false);
  assert.equal(separe.attribution, "Attribution : une bibliothèque, licence CC BY-SA (https://example.invalid/licence).");
});

test("une italique qui n'est pas une attribution reste dans le récit", () => {
  const corps = "Petrie décrit la palette (*Dyn 0*) comme un monument.";
  const separe = separerAttribution(corps);
  assert.equal(separe.recit, corps);
  assert.equal(separe.attribution, null);
});

test("la liste de sources collée au récit est retirée, le récit d'avant reste", () => {
  const corps = `Le fait s'arrête ici.

**Sources**

- Un livre — licence : domaine public.
- Un autre livre.`;
  assert.equal(retirerBlocSources(corps), "Le fait s'arrête ici.");
  assert.equal(retirerBlocSources("Le mot sources apparaît dans la phrase."), "Le mot sources apparaît dans la phrase.");
});
