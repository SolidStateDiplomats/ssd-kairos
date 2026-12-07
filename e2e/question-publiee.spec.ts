import { expect, test } from "@playwright/test";

test("la page question ne contient aucun texte d'un jour non publié", async ({ page }) => {
  await page.goto("/");
  const hrefs = [
    ...new Set(
      await page.locator("a[href^='/question/']").evaluateAll((elements) =>
        elements
          .map((element) => (element as HTMLAnchorElement).getAttribute("href"))
          .filter((href): href is string => Boolean(href)),
      ),
    ),
  ];
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    await page.goto(href);
    const texte = await page.locator("article").innerText();
    expect(texte).not.toMatch(/Au jour \d/i);
    expect(texte).not.toMatch(/des jours \d/i);
    expect(texte).not.toMatch(/aux jours \d/i);
    expect(texte).not.toContain("Verrouillé");
    expect(texte).not.toContain("Paraît le");
  }
});
