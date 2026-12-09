import assert from "node:assert/strict";
import test from "node:test";
import type { ElementPose } from "./affichage.ts";
import { largeurAffichee, libelleCourt, periodeAvecMarge, poserPoints, rangerIntervalles, roleEntite } from "./frise-placement.ts";

function entite(partiel: Partial<ElementPose>): ElementPose {
  return {
    id: "e",
    titre: "Nom",
    href: "/entites/e",
    debut: 1162,
    fin: 1205,
    hors: false,
    date: "1162 – 1205",
    description: null,
    cle: false,
    ...partiel,
  };
}

test("la piste tient dans le conteneur, et le mobile ne dépasse pas deux écrans", () => {
  assert.equal(largeurAffichee(960, false), 960);
  assert.equal(largeurAffichee(390, true), 780);
  assert.equal(largeurAffichee(0, false), 0);
  const marge = periodeAvecMarge(1120, 1368);
  assert.ok(marge.debut < 1120);
  assert.ok(marge.fin > 1368);
  assert.ok(1120 - marge.debut <= 20);
});

test("une entité sans date propre ou qui couvre tout le sujet quitte la frise", () => {
  assert.equal(roleEntite(entite({ dateOrigine: "periode_sujet" }), 1120, 1205), "puce");
  assert.equal(roleEntite(entite({ dateOrigine: null }), 1120, 1205), "puce");
  assert.equal(roleEntite(entite({ dateOrigine: "annees", debut: 1120, fin: 1205 }), 1120, 1205), "puce");
  assert.equal(roleEntite(entite({ dateOrigine: "annees", debut: 1162, fin: 1227 }), 1120, 1205), "barre");
  assert.equal(roleEntite(entite({ dateOrigine: "libelle", hors: true }), 1120, 1205), "marge");
  assert.equal(roleEntite(entite({ dateOrigine: undefined, debut: 1120, fin: 1205 }), 1120, 1205), "barre");
});

test("des barres qui ne se chevauchent pas partagent une ligne", () => {
  assert.deepEqual(
    rangerIntervalles([
      { debut: 1120, fin: 1140 },
      { debut: 1160, fin: 1180 },
      { debut: 1130, fin: 1150 },
    ]),
    [0, 0, 1],
  );
});

test("le libellé court reste un mot entier et les points tiennent dans la piste", () => {
  assert.equal(libelleCourt("Naissance de Temüjin", 40), "Naissance de Temüjin");
  assert.equal(libelleCourt("Le nom Tartare : plus ancienne date connue", 18).endsWith("…"), true);
  assert.equal(libelleCourt("Le nom Tartare : plus ancienne date connue", 18).includes("plus ancienne date"), false);
  const poses = poserPoints(
    [
      { annee: 1196, titre: "Naissance de Temüjin" },
      { annee: 1198, titre: "Bataille de Dalan Baljut" },
      { annee: 1202, titre: "Anéantissement des Tatars" },
      { annee: 1204, titre: "Défaite des Naïman" },
    ],
    1120,
    1205,
    1205 - 1120,
  );
  // largeur trop petite : les libellés se répartissent sans sortir
  const largeur = 400;
  const serrees = poserPoints(
    Array.from({ length: 12 }, (_, index) => ({ annee: 1195 + index, titre: `Événement assez long numéro ${index}` })),
    1190,
    1210,
    largeur,
    3,
  );
  for (const pose of serrees) {
    if (pose.ligne < 0) continue;
    assert.ok(pose.x >= 0);
    assert.ok(pose.x < largeur);
  }
  assert.ok(serrees.some((pose) => pose.grappe && pose.grappe.length > 1));
  assert.ok(poses.filter((pose) => pose.ligne >= 0).every((pose) => pose.libelle.length > 0));
});
