import assert from "node:assert/strict";
import test from "node:test";
import {
  anneeReferenceSujet,
  anneeSnapshotSujet,
  complementVille,
  elementsDepuis,
  villesDepuis,
  villesSansDoublon,
} from "./carte-couches.ts";

const DATES = [1118, 1200, 1250, 1305, 1368];

test("le snapshot du sujet privilégie une année comprise dans la période", () => {
  assert.equal(anneeSnapshotSujet(1120, 1205, DATES), 1200);
  assert.equal(anneeSnapshotSujet(1210, 1240, DATES), 1200);
  assert.equal(anneeSnapshotSujet(1120, 1368, DATES), 1250);
});

test("sans snapshot dans la période, l'année de référence reste le milieu", () => {
  assert.equal(anneeSnapshotSujet(1210, 1220, [1200, 1250]), 1200);
  assert.equal(anneeReferenceSujet(1210, 1220, []), 1215);
});

test("une ville déjà présente sur la carte du sujet n'est pas redessinée", () => {
  const villes = villesDepuis([
    { id: "a", titre: "Karakorum", nom_epoque: "Qaraqorum", latitude: 47.2, longitude: 102.8 },
    { id: "b", titre: "Trébizonde", nom_epoque: "Τραπεζοῦς", latitude: 41, longitude: 39.7 },
  ]);
  const restantes = villesSansDoublon(villes, [{ href: "/entites/a", latitude: 47.2, longitude: 102.8 }]);
  assert.deepEqual(
    restantes.map((ville) => ville.id),
    ["b"],
  );
  assert.equal(complementVille(villes[1]), "Trébizonde");
});

test("les éléments sans coordonnées sont écartés", () => {
  const elements = elementsDepuis([
    { id: "e", element_type: "evenement", titre: "Bataille", latitude: 22, longitude: 113 },
    { id: "x", element_type: "entite", titre: "Sans point" },
  ]);
  assert.equal(elements.length, 1);
  assert.equal(elements[0].elementType, "evenement");
});
