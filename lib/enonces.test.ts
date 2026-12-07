import assert from "node:assert/strict";
import test from "node:test";
import { auteurSourceVisible, enonceAffiche, sansNoticeAnglaise, titreSourceVisible } from "./enonces.ts";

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

test("une notice Pleiades en anglais quitte l'énoncé, le nom ancien reste", () => {
  assert.equal(
    sansNoticeAnglaise(
      "Pleiades décrit « Tanais (river) » (place 825398, types : river), objet cité sous le nom « Tanais ».",
    ),
    "Pleiades décrit « Tanais », objet cité sous le nom « Tanais ».",
  );
  assert.equal(titreSourceVisible("Pleiades: A Gazetteer of Past Places", "la base Pleiades"), "la base Pleiades");
  assert.equal(
    auteurSourceVisible(
      "Pleiades contributors (Institute for the Study of the Ancient World, New York University)",
    ),
    null,
  );
  assert.equal(auteurSourceVisible("Guillaume de Rubrouck"), "Guillaume de Rubrouck");
  assert.equal(titreSourceVisible("le récit de Rubrouck", null), "le récit de Rubrouck");
});

test("un libellé de source publié, s'il existe, remplace le nom en tête", () => {
  assert.equal(
    enonceAffiche("Le Country Study écrit que le limon est retenu.", "La notice du Congrès"),
    "La notice du Congrès écrit que le limon est retenu.",
  );
  assert.equal(enonceAffiche("Hérodote écrit que le Nil monte.", "La notice du Congrès"), "Hérodote écrit que le Nil monte.");
});
