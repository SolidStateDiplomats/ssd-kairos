import assert from "node:assert/strict";
import test from "node:test";
import { enonceAffiche } from "./enonces.ts";

test("le préfixe Country Study devient le libellé du Congrès, le reste est intact", () => {
  assert.equal(
    enonceAffiche("Le Country Study écrit que les barrages ont affecté la fertilité."),
    "L'étude de la Bibliothèque du Congrès écrit que les barrages ont affecté la fertilité.",
  );
  assert.equal(
    enonceAffiche("Le Country Study écrit qu'avant l'achèvement du haut barrage"),
    "L'étude de la Bibliothèque du Congrès écrit qu'avant l'achèvement du haut barrage",
  );
  assert.equal(enonceAffiche("Hérodote écrit que Chéops fit creuser."), "Hérodote écrit que Chéops fit creuser.");
  assert.equal(enonceAffiche("Egypt: A Country Study"), "Egypt: A Country Study");
});

test("un libellé de source publié, s'il existe, remplace le nom en tête", () => {
  assert.equal(
    enonceAffiche("Le Country Study écrit que le limon est retenu.", "La notice du Congrès"),
    "La notice du Congrès écrit que le limon est retenu.",
  );
  assert.equal(enonceAffiche("Hérodote écrit que le Nil monte.", "La notice du Congrès"), "Hérodote écrit que le Nil monte.");
});
