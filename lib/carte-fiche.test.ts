import assert from "node:assert/strict";
import test from "node:test";
import { geoEvenement } from "./carte-fiche.ts";

test("l'événement garde sa géométrie et ne reprend le lieu que s'il n'en a pas", () => {
  const propre = { type: "Point", coordinates: [21, 36] };
  assert.equal(geoEvenement({ geojson: propre, latitude: 36, longitude: 21 }, { geojson: null, latitude: 1, longitude: 2 }), propre);
  assert.deepEqual(geoEvenement({ geojson: null, latitude: null, longitude: null }, { geojson: null, latitude: 31.4, longitude: 46.1 }), {
    type: "Point",
    coordinates: [46.1, 31.4],
  });
  assert.equal(geoEvenement({ geojson: null, latitude: null, longitude: null }, null), null);
});
