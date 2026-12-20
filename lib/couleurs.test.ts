import assert from "node:assert/strict";
import test from "node:test";
import { attribuerCouleurs, attribuerIndices, couleurDepuisIndex, indicePrefere } from "./couleurs.ts";
import { cleCouleur } from "./egypte.ts";

function couleurPour(
  props: { id?: string; nom_normalise?: string | null; nom_source?: string | null; subjecto?: string | null },
  autres: readonly { cle: string; boite: null }[] = [],
  position = 0,
) {
  const cle = cleCouleur(props);
  const entrees = [...autres];
  entrees.splice(position, 0, { cle, boite: null });
  return attribuerCouleurs(entrees).get(cle);
}

test("le même nom_normalise garde la même couleur malgré un autre id et une autre place", () => {
  const empire1894 = {
    id: "3ba9a471-dc2e-4132-93fc-d83dd2f8e072",
    nom_normalise: "Empire russe",
    nom_source: "Russian Empire",
  };
  const empire1900 = {
    id: "bf72fc8e-096b-4795-bc64-e8b55d315eeb",
    nom_normalise: "Empire russe",
    nom_source: "Russian Empire",
  };
  const autres1894 = [
    { cle: cleCouleur({ nom_normalise: "Empire ottoman" }), boite: null },
    { cle: cleCouleur({ nom_normalise: "Autriche-Hongrie" }), boite: null },
  ];
  const autres1900 = [
    { cle: cleCouleur({ nom_normalise: "Empire allemand" }), boite: null },
    { cle: cleCouleur({ nom_normalise: "France" }), boite: null },
    { cle: cleCouleur({ nom_normalise: "Japon" }), boite: null },
  ];
  const couleur1894 = couleurPour(empire1894, autres1894, 1);
  const couleur1900 = couleurPour(empire1900, autres1900, 2);
  assert.deepEqual(couleur1894, couleur1900);
  assert.deepEqual(couleur1894, couleurDepuisIndex(indicePrefere("empire russe")));
});

test("la clé ignore la casse, les espaces superflus et les accents", () => {
  const variantes = ["Empire russe", "  EMPIRE   RUSSE ", "Émpire russe", "empire russe"];
  const couleurs = variantes.map((nom) => couleurPour({ nom_normalise: nom, id: nom }));
  for (const couleur of couleurs) assert.deepEqual(couleur, couleurs[0]);
  assert.equal(cleCouleur({ nom_normalise: "  Émpire   russe " }), "empire russe");
});

test("sans nom_normalise, la clé retombe sur nom_source puis subjecto", () => {
  assert.equal(cleCouleur({ nom_normalise: null, nom_source: "Russian Empire", subjecto: "Autre" }), "russian empire");
  assert.equal(cleCouleur({ nom_normalise: "  ", nom_source: null, subjecto: "Russian Empire" }), "russian empire");
  assert.equal(
    cleCouleur({ nom_normalise: null, nom_source: "  ", subjecto: null, id: "BF72FC8E-096B-4795-BC64-E8B55D315EEB" }),
    "bf72fc8e-096b-4795-bc64-e8b55d315eeb",
  );
  const parSource = couleurPour({ nom_source: "Russian Empire", id: "aaa" });
  const parSubjecto = couleurPour({ subjecto: "Russian Empire", id: "bbb" });
  assert.deepEqual(parSource, parSubjecto);
});

test("l'indice ne dépend ni de l'ordre ni des boîtes voisines", () => {
  const gauche = attribuerIndices([
    { cle: "empire russe", boite: { minLon: 0, minLat: 0, maxLon: 1, maxLat: 1 } },
    { cle: "france", boite: { minLon: 0.2, minLat: 0.2, maxLon: 1.2, maxLat: 1.2 } },
  ]);
  const droite = attribuerIndices([
    { cle: "france", boite: { minLon: 10, minLat: 10, maxLon: 11, maxLat: 11 } },
    { cle: "empire russe", boite: { minLon: 40, minLat: 40, maxLon: 50, maxLat: 50 } },
  ]);
  assert.equal(gauche.get("empire russe"), droite.get("empire russe"));
  assert.equal(gauche.get("empire russe"), indicePrefere("Empire russe"));
});
