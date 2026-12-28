import { expect, test } from "@playwright/test";

test("find a question by category, read it and go back to the same list", async ({ page }) => {
  await page.goto("/questions");
  await expect(page.getByText("48 vragen", { exact: true })).toBeVisible();

  await page.getByRole("navigation", { name: "Categorieën" }).getByRole("link", { name: /^React/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React");
  await expect(page.getByText("6 vragen", { exact: true })).toBeVisible();

  const question = page.locator(".question-row").nth(2);
  const prompt = await question.locator(".question-prompt").textContent();
  await question.click();
  await page.getByRole("link", { name: "Open op een eigen pagina" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(prompt!);
  await expect(page.getByText("Het verschil:")).toBeVisible();

  await page.goBack();
  await expect(page.getByText("6 vragen", { exact: true })).toBeVisible();
});

test("search while typing and keep the search after a refresh", async ({ page }) => {
  await page.goto("/questions");
  const search = page.getByRole("searchbox");
  await search.fill("strict mode");
  await expect(page.getByRole("button", { name: "Waarom lijkt een effect twee keer te starten in Strict Mode?" })).toBeVisible();
  await expect(page).toHaveURL(/q=strict/);
  await page.reload();
  await expect(search).toHaveValue("strict mode");

  await search.fill("bestaatniet");
  await expect(page.getByText("Geen vragen met “bestaatniet”")).toBeVisible();
  await page.getByRole("link", { name: "Toon alle vragen" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByText("48 vragen", { exact: true })).toBeVisible();
});

test("start practising the category that is open", async ({ page }) => {
  await page.goto("/questions");
  await page.getByRole("navigation", { name: "Categorieën" }).getByRole("link", { name: /^Angular/ }).click();
  await page.getByRole("link", { name: "Oefen deze categorie" }).click();
  await expect(page.getByRole("checkbox", { name: /Angular/ })).toBeChecked();
});

test("choose a category on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/questions");
  await page.getByRole("combobox", { name: "Categorie" }).selectOption({ label: "React (6)" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("an unknown question gives a clear page", async ({ page }) => {
  for (const id of ["00000000-0000-4000-8000-000000000000", "geen-id"]) {
    await page.goto(`/questions/${id}`);
    await expect(page.getByText("Deze pagina staat niet op het bord.")).toBeVisible();
  }
});

test("look something up with the keyboard only, from any page", async ({ page }) => {
  await page.goto("/practice");
  await expect(page.getByRole("button", { name: "Start de ronde" })).toBeVisible();
  await page.keyboard.press("/");
  const search = page.getByRole("searchbox");
  await expect(search).toBeFocused();

  // Enter right after typing, before the results are there.
  await page.keyboard.type("strict mode");
  await page.keyboard.press("Enter");
  const first = page.locator(".question-row").first();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(first).toContainText("Strict Mode");
  await expect(page.getByText("Het verschil:")).toBeVisible();
  await expect(search).toBeFocused();
  await expect(page).toHaveURL(/\/questions\?q=strict/);
  await expect.poll(() => page.evaluate(() => CSS.highlights.get("search")?.size ?? 0)).toBeGreaterThan(1);

  // The next search starts with a closed list.
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("state");
  await expect(page.getByText(/met “state”/)).toBeVisible();
  await expect(page.locator('.question-row[aria-expanded="true"]')).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".question-row").nth(1)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Enter");
  await expect(page.locator(".question-row").nth(1)).toHaveAttribute("aria-expanded", "false");
});

test("the search shortcut leaves a note alone", async ({ page }) => {
  await page.goto("/practice?size=1");
  await page.getByRole("button", { name: "Start de ronde" }).click();
  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  const note = page.getByLabel("Notitie voor jezelf");
  await note.pressSequentially("en/of");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(note).toHaveValue("en/of");
  await page.getByRole("button", { name: /Goed/ }).click();
  await expect(page).toHaveURL(/\/result$/);
});

test("long code does not make the page wider than a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/questions");
  await page.waitForLoadState("networkidle");
  for (const row of await page.locator(".question-row").all()) await row.click();
  const code = page.locator("pre.code");
  await expect(code.first()).toBeVisible();
  expect(await code.evaluateAll((all) => all.some((one) => one.scrollWidth > one.clientWidth))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
