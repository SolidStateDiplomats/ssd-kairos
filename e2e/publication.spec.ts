import { expect, test } from "@playwright/test";

test("fixtures : jour absent en 404, pas de lien, deux questions dans l'ordre", async ({ page }) => {
  await page.goto("/");
  const questions = page.locator("article a[href^='/question/']");
  await expect(questions).toHaveCount(2);
  await expect(questions.nth(0)).toContainText("Question récente");
  await expect(questions.nth(1)).toContainText("Question ancienne");
  await expect(page.getByText("Question sans jour")).toHaveCount(0);
  await expect(page.locator("a[href='/jour/jour-cache']")).toHaveCount(0);

  await questions.nth(0).click();
  await expect(page.getByRole("link", { name: /Jour déjà paru/ })).toBeVisible();
  await expect(page.locator("a[href='/jour/jour-cache']")).toHaveCount(0);
  await expect(page.getByText("Jour suivant demain à 6h")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Où" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Qui" })).toHaveCount(0);

  const cache = await page.goto("/jour/jour-cache");
  expect(cache?.status()).toBe(404);

  await page.goto("/jour/jour-visible");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Jour déjà paru");
  await expect(page.getByText("Récit de fixture.")).toBeVisible();
  await expect(page.getByText("Jour suivant demain à 6h")).toBeVisible();
  await expect(page.locator("a[href='/jour/jour-cache']")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Jour suivant/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Où" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Pourquoi" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Qui" })).toHaveCount(0);

  const revalidation = await page.request.post("/api/revalidate");
  expect(revalidation.status()).toBe(503);
});
