import assert from "node:assert/strict";
import test from "node:test";
import { aDeLaGeometrie, lireLieuxEpisode, nomAncien } from "./lieux.ts";

test("le nom ancien s'affiche, pas le nom actuel ni un titre anglais", () => {
  assert.equal(nomAncien("Soldaia"), "Soldaia");
  assert.equal(nomAncien("Etilia"), "Etilia");
  assert.equal(nomAncien("Tanais"), "Tanais");
  assert.equal(nomAncien("Nile River"), null);
  assert.equal(nomAncien("The Great Pyramid at Giza"), null);
  assert.equal(nomAncien("types : river"), null);
  assert.equal(nomAncien("  "), null);
});

test("les lieux lus viennent des vues, sans fait_brut", async () => {
  const appels: string[] = [];
  const couche = await lireLieuxEpisode("38174bfe-8494-4005-86f3-627fb0c58c22", async (chemin) => {
    appels.push(chemin);
    if (chemin.includes("v_element_lieux")) {
      return {
        etat: "ok",
        lignes: [
          {
            lieu_id: "a",
            ordre: 2,
            nom_source: "Etilia",
            nom_normalise: "Volga",
            nom_affiche: "Volga",
            type_geo: "point",
            geometrie_geojson: { type: "Point", coordinates: [47.5, 48.7] },
            approximatif: true,
            referentiel: "geonames",
            licence: "CC BY 4.0",
          },
          {
            lieu_id: "b",
            ordre: 1,
            nom_source: "Nile River",
            type_geo: "point",
            geometrie_geojson: { type: "Point", coordinates: [31, 30] },
            approximatif: false,
          },
        ],
      };
    }
    return {
      etat: "ok",
      lignes: [
        { trajet: "route", ordre: 1, lieu_id: "a", type_geo: "point", geometrie_geojson: null },
      ],
    };
  });
  assert.equal(appels.some((chemin) => chemin.includes("fait_brut")), false);
  assert.equal(couche.lieux.length, 1);
  assert.equal(couche.lieux[0]?.nom, "Etilia");
  assert.equal(couche.lieux[0]?.approximatif, true);
  assert.equal(couche.trajets[0]?.etapes[0]?.nom, "Etilia");
  assert.equal(couche.attributions[0]?.attribution, "GeoNames, CC BY 4.0");
  assert.equal(aDeLaGeometrie(couche), true);
});
