import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("l'hydrographie publiée n'a pas de toponyme moderne et garde le Nil", () => {
  for (const nom of ["oceans", "fleuves", "lacs", "cotes"]) {
    const collection = JSON.parse(readFileSync(`public/hydrographie/${nom}.geojson`, "utf8")) as {
      features: { properties: Record<string, unknown> }[];
    };
    assert.ok(collection.features.length > 0);
    for (const feature of collection.features) {
      assert.deepEqual(Object.keys(feature.properties), ["role"]);
    }
  }
  const fleuves = JSON.parse(readFileSync("public/hydrographie/fleuves.geojson", "utf8")) as {
    features: { properties: { role: string } }[];
  };
  assert.ok(fleuves.features.some((feature) => feature.properties.role === "nil"));
  const oceans = JSON.parse(readFileSync("public/hydrographie/oceans.geojson", "utf8")) as {
    features: { properties: { role: string } }[];
  };
  assert.ok(oceans.features.every((feature) => feature.properties.role === "ocean"));
});
