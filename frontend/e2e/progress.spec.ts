import { expect, test } from "@playwright/test";

test("a review shows up in the progress, on the home page and in the question list", async ({ page }) => {
  await page.goto("/progress");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText(/^\d+ van 48 vragen geoefend\.$/);
  const before = Number.parseInt((await title.textContent())!);

  await page.goto("/practice?size=1");
  await page.getByRole("button", { name: "Start de ronde" }).click();
  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  const prompt = (await page.getByRole("heading", { level: 1 }).textContent())!;
  await page.getByRole("button", { name: /Twijfel/ }).click();
  await expect(page).toHaveURL(/\/result$/);

  await page.getByRole("link", { name: "Voortgang" }).click();
  await expect(title).toHaveText(`${before + 1} van 48 vragen geoefend.`);
  await expect(page.getByRole("img", { name: /[1-9]\d* lastig/ }).first()).toBeVisible();
  await expect(page.getByText("Er staat nog niets gepland")).toBeHidden();

  await page.getByRole("link", { name: "Interviewtrainer" }).click();
  await expect(page.getByRole("heading", { name: "Vraagt je aandacht" })).toBeVisible();
  await expect(page.getByText("1 twijfel", { exact: true }).first()).toBeVisible();

  await page.goto(`/questions?${new URLSearchParams({ q: prompt })}`);
  const row = page.getByRole("button", { name: prompt });
  await expect(row).toContainText("Twijfel");
  await row.click();
  await expect(page.getByText(/^1 keer geoefend, opnieuw vanaf/)).toBeVisible();
});
