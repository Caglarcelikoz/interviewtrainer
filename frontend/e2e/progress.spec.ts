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

test("rate a question from its own page and correct a wrong click", async ({ page }) => {
  await page.goto("/questions?q=strict+mode");
  const row = page.getByRole("button", { name: /Strict Mode/ });
  await row.click();
  await page.getByRole("link", { name: "Open op een eigen pagina" }).click();
  await expect(page).toHaveURL(/\/questions\/[0-9a-f-]+$/);
  const ratings = page.getByRole("group", { name: "Hoe goed ken je deze vraag?" });
  const reviews = page.getByRole("region", { name: "Je beoordelingen" }).getByRole("listitem");
  const before = await reviews.count();

  await ratings.getByRole("button", { name: "Opnieuw" }).click();
  await expect(reviews).toHaveCount(before + 1);
  await expect(reviews.first()).toContainText("Opnieuw");
  await ratings.getByRole("button", { name: "Goed" }).click();
  await expect(reviews.first()).toContainText("Goed");
  await expect(reviews).toHaveCount(before + 1);

  await page.reload();
  await expect(ratings.getByRole("button", { name: "Goed" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/questions?q=strict+mode");
  await expect(row).toContainText("Goed");
  await row.click();
  await ratings.getByRole("button", { name: "Twijfel" }).click();
  await expect(row).toContainText("Twijfel");
});
