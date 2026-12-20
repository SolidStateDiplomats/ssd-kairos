import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PANES_CARTE, Z_INFOBULLE, Z_POPUP, poserPanesCarte } from "./panes-carte.ts";

test("les marqueurs restent au-dessus des snapshots et sous les infobulles", () => {
  assert.equal(PANES_CARTE.snapshots.zIndex, 400);
  assert.equal(PANES_CARTE.villes.zIndex, 620);
  assert.equal(PANES_CARTE.elements.zIndex, 640);
  assert.ok(PANES_CARTE.snapshots.zIndex < PANES_CARTE.villes.zIndex);
  assert.ok(PANES_CARTE.villes.zIndex < PANES_CARTE.elements.zIndex);
  assert.ok(PANES_CARTE.elements.zIndex < Z_INFOBULLE);
  assert.ok(Z_INFOBULLE < Z_POPUP);
});

test("poserPanesCarte crée les panes et fixe leur z-index", () => {
  const panes = new Map<string, HTMLElement>();
  poserPanesCarte({
    getPane: (nom) => panes.get(nom),
    createPane: (nom) => {
      const element = { style: { zIndex: "" } } as HTMLElement;
      panes.set(nom, element);
      return element;
    },
  });
  assert.equal(panes.get("snapshotsPane")?.style.zIndex, "400");
  assert.equal(panes.get("villesPane")?.style.zIndex, "620");
  assert.equal(panes.get("elementsPane")?.style.zIndex, "640");
});

test("les deux cartes placent frontières, villes et éléments dans leurs panes", () => {
  const monde = readFileSync(new URL("../components/carte-leaflet.tsx", import.meta.url), "utf8");
  const sujet = readFileSync(new URL("../components/carte-geo.tsx", import.meta.url), "utf8");
  for (const source of [monde, sujet]) {
    assert.match(source, /poserPanesCarte/);
    assert.match(source, /PANES_CARTE\.snapshots\.nom/);
    assert.match(source, /PANES_CARTE\.villes\.nom/);
    assert.match(source, /PANES_CARTE\.elements\.nom/);
  }
  assert.match(sujet, /pointToLayer:[\s\S]*pane: PANES_CARTE\.elements\.nom/);
  assert.match(monde, /L\.svg\(\{ pane: PANES_CARTE\.villes\.nom \}\)/);
  assert.match(monde, /L\.svg\(\{ pane: PANES_CARTE\.elements\.nom \}\)/);
});
