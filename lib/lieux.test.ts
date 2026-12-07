import assert from "node:assert/strict";
import test from "node:test";
import { empriseLieux, libelleEtapes, lieuxFictifs, lireLieuxEpisode, nomLieu, pointRepresentatif, type LectureLieux } from "./lieux.ts";

test("le nom affiché prime, puis le nom français, puis la source", () => {
  assert.equal(nomLieu("Carrières", "Autre", "Quarries"), "Carrières");
  assert.equal(nomLieu(null, "Carrières", "Quarries"), "Carrières");
  assert.equal(nomLieu("  ", null, "Quarries"), "Quarries");
});

test("le point représentatif est le point, le milieu ou le centroïde", () => {
  assert.deepEqual(pointRepresentatif({ type: "Point", coordinates: [31, 26] }), { latitude: 26, longitude: 31 });
  assert.deepEqual(
    pointRepresentatif({
      type: "LineString",
      coordinates: [
        [0, 0],
        [10, 0],
      ],
    }),
    { latitude: 0, longitude: 5 },
  );
  const centre = pointRepresentatif({
    type: "Polygon",
    coordinates: [
      [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
        [0, 0],
      ],
    ],
  });
  assert.equal(centre?.latitude, 2);
  assert.equal(centre?.longitude, 2);
});

test("l'emprise couvre les lieux localisables", () => {
  const emprise = empriseLieux(lieuxFictifs());
  assert.ok(emprise);
  const [ouest, sud, est, nord] = emprise;
  assert.ok(ouest <= 31.05);
  assert.ok(est >= 32.2);
  assert.ok(sud <= 26.4);
  assert.ok(nord >= 27.6);
});

test("une vue vide reste vide hors des exemples", async () => {
  const lire = async (): Promise<LectureLieux> => ({ etat: "ok", lignes: [] });
  const couche = await lireLieuxEpisode("00000000-0000-4000-8000-00000000f1c7", lire, false);
  assert.equal(couche.lieux.length, 0);
  assert.equal(couche.trajets.length, 0);
});

test("les exemples fictifs ne portent que des noms de test", async () => {
  const couche = lieuxFictifs();
  assert.ok(couche.lieux.every((lieu) => /fictif/i.test(lieu.nom)));
  assert.equal(libelleEtapes(couche.trajets[0]), "1. Carrières fictif → 2. Traversée fictif (fictif) → 3. Plateau fictif");
  const vide = await lireLieuxEpisode("pas-un-uuid", async () => ({ etat: "ok", lignes: [] }), true);
  assert.equal(vide.lieux[0]?.nom, "Carrières fictif");
});

test("une ligne publiée garde le nom affiché et le fait", async () => {
  const lire = async (chemin: string): Promise<LectureLieux> => {
    if (chemin.includes("v_element_lieux")) {
      return {
        etat: "ok",
        lignes: [
          {
            lieu_id: "11111111-1111-4111-8111-111111111111",
            ordre: 2,
            nom_affiche: "Memphis publiée",
            nom_normalise: "Autre",
            nom_source: "Memphis",
            type_geo: "point",
            geometrie_geojson: { type: "Point", coordinates: [31.2, 29.8] },
            approximatif: false,
            fait_ids: ["22222222-2222-4222-8222-222222222222"],
            attribution: "Un référentiel",
            licence: "cc_by",
            referentiel_url: "https://example.invalid/ref",
          },
        ],
      };
    }
    if (chemin.includes("v_element_trajet")) return { etat: "ok", lignes: [] };
    return {
      etat: "ok",
      lignes: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          enonce: "Un énoncé publié.",
          source: { libelle_affichage: "Une source" },
        },
      ],
    };
  };
  const couche = await lireLieuxEpisode("00000000-0000-4000-8000-00000000f1c7", lire, false);
  assert.equal(couche.lieux[0]?.nom, "Memphis publiée");
  assert.equal(couche.lieux[0]?.faits[0]?.enonce, "Un énoncé publié.");
  assert.equal(couche.lieux[0]?.faits[0]?.sourceLibelle, "Une source");
  assert.equal(couche.attributions[0]?.licence, "CC BY");
});

test("une fiche ancienne change de nom, un doublon quitte le lieu et le trajet", async () => {
  const lire = async (chemin: string): Promise<LectureLieux> => {
    if (chemin.includes("v_element_lieux")) {
      return {
        etat: "ok",
        lignes: [
          { lieu_id: "95d7fd8e-2955-4348-895d-9f641d930218", ordre: 1, nom_affiche: "Soudak", nom_source: "Soldaia", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [34.8, 44.8] } },
          { lieu_id: "cbab343e-e413-448b-afd0-3b7988f3c08a", ordre: 2, nom_affiche: "Temple of Abu Simbel (GeoNames 362040)", nom_source: "Abou Simbel (GeoNames)", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [31.6, 22.3] } },
          { lieu_id: "c668048c-9094-4d59-8dc9-74cc3b29c6d1", ordre: 3, nom_affiche: "Isthme de Perekop", nom_source: "Taphros", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [33.7, 46.1] } },
        ],
      };
    }
    if (chemin.includes("v_element_trajet")) {
      return {
        etat: "ok",
        lignes: [
          { trajet: "route", ordre: 1, lieu_id: "95d7fd8e-2955-4348-895d-9f641d930218", lieu_nom: "Soudak", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [34.8, 44.8] } },
          { trajet: "route", ordre: 2, lieu_id: "cbab343e-e413-448b-afd0-3b7988f3c08a", lieu_nom: "Abou Simbel", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [31.6, 22.3] } },
          { trajet: "route", ordre: 3, lieu_id: "c668048c-9094-4d59-8dc9-74cc3b29c6d1", lieu_nom: "Isthme de Perekop", type_geo: "point", geometrie_geojson: { type: "Point", coordinates: [33.7, 46.1] } },
        ],
      };
    }
    return { etat: "ok", lignes: [] };
  };
  const couche = await lireLieuxEpisode("00000000-0000-4000-8000-00000000f1c7", lire, false);
  assert.deepEqual(couche.lieux.map((lieu) => lieu.nom), ["Soldaia", "Isthme de Perekop"]);
  assert.equal(libelleEtapes(couche.trajets[0]), "1. Soldaia → 3. Isthme de Perekop");
});
