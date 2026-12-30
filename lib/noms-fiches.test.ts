import assert from "node:assert/strict";
import test from "node:test";
import { libelleLangue, nomsChronologiques, periodeNom, pointDepuisGeojson } from "./noms-fiches.ts";
import { navigationThemes } from "./navigation-themes-fiche.ts";

test("les noms datés se suivent dans l'ordre chronologique", () => {
  const noms = nomsChronologiques([
    { nom: "Istanbul", langue: "fr", debutAnnee: 1930, finAnnee: null, approximatif: false },
    { nom: "Byzantion", langue: "grc", debutAnnee: -667, finAnnee: 330, approximatif: true },
    { nom: "Konstantiniyye", langue: "ota", debutAnnee: 1453, finAnnee: 1930, approximatif: false },
  ]);
  assert.deepEqual(
    noms.map((nom) => nom.nom),
    ["Byzantion", "Konstantiniyye", "Istanbul"],
  );
  assert.equal(periodeNom(noms[0]!), "vers 667 av. J.-C. – 330");
  assert.equal(periodeNom({ nom: "Tsargrad", langue: "orv", debutAnnee: 900, finAnnee: null, approximatif: true }), "depuis vers 900");
  assert.equal(libelleLangue("grc"), "grec ancien");
});

test("un polygone sans latitude donne un point central", () => {
  const point = pointDepuisGeojson({
    type: "Polygon",
    coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]],
  });
  assert.equal(point?.longitude, 0.8);
  assert.equal(point?.latitude, 0.8);
});

test("les thèmes se suivent selon la date de début, puis l'ordre de la trame", () => {
  const navigation = navigationThemes(
    [
      { id: "b", titre: "Second", debutAnnee: 1200, ordreTrame: 2 },
      { id: "a", titre: "Premier", debutAnnee: -800, ordreTrame: 9 },
      { id: "c", titre: "Troisième", debutAnnee: 1200, ordreTrame: 3 },
    ],
    "b",
  );
  assert.equal(navigation.precedent?.id, "a");
  assert.equal(navigation.suivant?.id, "c");
  assert.equal(navigation.index, 1);
  assert.equal(navigation.total, 3);
});
