import { expect, test } from "@playwright/test";

/** UUID inexistant : un identifiant non UUID fait échouer PostgREST. */
const EPISODE_FICTIF = "00000000-0000-4000-8000-00000000f1c7";

function exemples(baseURL: string | undefined): boolean {
  return Boolean(baseURL?.includes(":3100"));
}

test("un épisode fictif sans carte n'ouvre pas Leaflet", async ({ page, baseURL }) => {
  test.skip(!exemples(baseURL), "réservé au serveur d'exemples");
  const erreurs: string[] = [];
  page.on("pageerror", (erreur) => erreurs.push(erreur.message));
  await page.goto(`/jour/${EPISODE_FICTIF}`);
  await expect(page.getByRole("heading", { name: "Jour fictif sans carte" })).toBeVisible();
  await expect(page.getByText("Carrières fictif").first()).toBeVisible();
  await expect(page.getByText("Lieux cités sans position connue")).toBeVisible();
  await expect(page.getByText("Lieu fictif sans position")).toBeVisible();
  await expect(page.locator("[data-legende-trajet]")).toContainText("Traversée fictif");
  await expect(page.locator(".leaflet-container")).toHaveCount(1);
  expect(erreurs).toEqual([]);
});
