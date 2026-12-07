import assert from "node:assert/strict";
import test from "node:test";
import { NOMBRE_FICHES_ANCIENNES, NOMBRE_FICHES_MASQUEES, nomDeFiche, nomSourceNettoye } from "./toponymes.ts";

const SOLDAIA = "95d7fd8e-2955-4348-895d-9f641d930218";
const TANAIS = "49c4b924-8d30-42d9-a2c3-04c564cd7c8d";
const ETILIA = "9e3f9b34-88e2-4f76-be6b-9099de40c51e";
const ELEPHANTINE = "474ebe4b-311e-48d0-8a06-88d2dfb5c04c";
const SILSILA = "e17e1625-93cf-4074-be60-f56b6eeec913";
const DOUBLON = "cbab343e-e413-448b-afd0-3b7988f3c08a";
const AUTRE = "c668048c-9094-4d59-8dc9-74cc3b29c6d1";

test("les deux listes ont la taille décidée et ne se recouvrent pas", () => {
  assert.equal(NOMBRE_FICHES_ANCIENNES, 64);
  assert.equal(NOMBRE_FICHES_MASQUEES, 7);
  assert.equal(nomDeFiche({ ficheId: SOLDAIA, nomCourant: "Soudak", nomSource: "Soldaia" }), "Soldaia");
  assert.equal(nomDeFiche({ ficheId: DOUBLON, nomCourant: "Abou Simbel", nomSource: "Abou Simbel (GeoNames)" }), null);
});

test("une fiche ancienne affiche la source, sans suffixe technique", () => {
  assert.equal(nomDeFiche({ ficheId: TANAIS, nomCourant: "Don", nomSource: "Tanais" }), "Tanais");
  assert.equal(nomDeFiche({ ficheId: ETILIA, nomCourant: "Volga", nomSource: "Etilia" }), "Etilia");
  assert.equal(
    nomDeFiche({ ficheId: SILSILA, nomCourant: "Gebel al Silsila (Pleiades 39389133)", nomSource: "Gebel el-Silsila (Pleiades)" }),
    "Gebel el-Silsila",
  );
  assert.equal(nomSourceNettoye("Assiout (GeoNames)"), "Assiout");
  assert.equal(nomSourceNettoye("Éléphantine (île d’Assouan)"), "Éléphantine (île d’Assouan)");
  assert.equal(
    nomDeFiche({ ficheId: ELEPHANTINE, nomCourant: "Jazīrat Aswān (GeoNames 359790)", nomSource: "Éléphantine (île d’Assouan)" }),
    "Éléphantine (île d’Assouan)",
  );
});

test("une autre fiche garde le nom publié et n'est pas masquée", () => {
  assert.equal(nomDeFiche({ ficheId: AUTRE, nomCourant: "Isthme de Perekop", nomSource: "Taphros" }), "Isthme de Perekop");
  assert.equal(nomDeFiche({ ficheId: null, nomCourant: "Memphis publiée", nomSource: "Memphis" }), "Memphis publiée");
});
