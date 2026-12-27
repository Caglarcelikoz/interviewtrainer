import { expect, test } from "@playwright/test";

test("walk through the steps with links, keys and history", async ({ page }) => {
  await page.goto("/system-design/basis?step=99");
  const board = page.getByRole("img", { name: /^Basisdiagram/ });
  await expect(board).toHaveAccessibleName(/stap 1 van 5/);

  await page.getByRole("button", { name: "2. Spreiden" }).click();
  await expect(page).toHaveURL(/step=2$/);
  await expect(page.getByText("Nieuw: Load balancer")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(board).toHaveAccessibleName(/stap 3 van 5.*Redis/);
  await page.reload();
  await expect(board).toHaveAccessibleName(/stap 3 van 5/);
  await page.goBack();
  await expect(board).toHaveAccessibleName(/stap 2 van 5/);
});

test("a block that stays moves to its new place instead of being replaced", async ({ page }) => {
  await page.goto("/system-design/basis");
  const api = page.locator(".diagram-node", { hasText: "API" });
  await api.evaluate((node) => node.setAttribute("data-same", "yes"));
  const before = (await api.boundingBox())!.x;
  await page.getByRole("button", { name: "2. Spreiden" }).click();
  await expect(api).toHaveAttribute("data-same", "yes");
  await expect(api).toContainText("API × N");
  await expect.poll(async () => (await api.boundingBox())!.x).toBeGreaterThan(before + 200);
});

test("the enlarged diagram keeps the step and gives the focus back", async ({ page }) => {
  await page.goto("/system-design/basis?step=3");
  const enlarge = page.getByRole("button", { name: "Vergroot het diagram" });
  await enlarge.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "4. Achtergrond" }).click();
  await expect(dialog.getByRole("img")).toHaveAccessibleName(/stap 4 van 5/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(enlarge).toBeFocused();
  await expect(page).toHaveURL(/step=4$/);
});

test("the page fits on a phone and the diagram scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/system-design/basis?step=5");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const scrolls = await page.locator(".diagram-scroll").evaluate((area) => area.scrollWidth > area.clientWidth);
  expect(scrolls).toBe(true);
});

test("goes on to a classic case with its diagram", async ({ page }) => {
  await page.goto("/system-design/basis");
  await page.getByRole("link", { name: "Oefen een klassieke case" }).click();
  await expect(page.getByText("Je oefent nu alleen klassieke cases.")).toBeVisible();
  await expect(page.getByText("12 vragen beschikbaar.")).toBeVisible();
  await page.getByRole("button", { name: "Start de ronde" }).click();
  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  await expect(page.getByRole("img", { name: "Schema van de oplossing" })).toBeVisible();
  await page.getByRole("button", { name: /Goed/ }).click();
  await expect(page).toHaveURL(/\/result$/);
});
