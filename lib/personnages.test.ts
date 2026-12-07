import assert from "node:assert/strict";
import test from "node:test";
import { lirePersonnagesEpisode, personnagesDepuis } from "./personnages.ts";

test("une fiche garde le nom, le rôle et l'époque, dans l'ordre", () => {
  const fiches = personnagesDepuis([
    { ordre: 2, nom: "Marco Polo", role_ligne: "Noble citoyen de Venise.", epoque_libelle: null },
    { ordre: 1, nom: "  Chinghis  ", role_ligne: " Chef des Tartares. ", epoque_libelle: " 1206 " },
    { ordre: 3, nom: "   ", role_ligne: "sans nom", epoque_libelle: "1254–1324" },
  ]);
  assert.deepEqual(fiches, [
    { ordre: 1, nom: "Chinghis", role: "Chef des Tartares.", epoque: "1206" },
    { ordre: 2, nom: "Marco Polo", role: "Noble citoyen de Venise.", epoque: null },
  ]);
});

test("les fiches viennent de v_element_personnages, filtrées sur l'épisode", async () => {
  const appels: string[] = [];
  const fiches = await lirePersonnagesEpisode("55477298-58e8-4ed4-b93a-6efe4b3b1873", async (chemin) => {
    appels.push(chemin);
    return {
      etat: "ok",
      lignes: [{ ordre: 18, nom: "Marco Polo", role_ligne: "Ambassadeur.", epoque_libelle: "" }],
    };
  });
  assert.match(appels[0] ?? "", /v_element_personnages/);
  assert.match(appels[0] ?? "", /episode_id=eq\.55477298-58e8-4ed4-b93a-6efe4b3b1873/);
  assert.match(appels[0] ?? "", /order=ordre\.asc/);
  assert.equal(fiches[0]?.epoque, null);
  assert.equal(fiches[0]?.nom, "Marco Polo");
});
