import { expect, type Page, test } from "@playwright/test";

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const LIGHT = "rgb(247, 249, 250)";
const DARK = "rgb(20, 25, 31)";

test("follows the system until you choose, and remembers the choice", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/questions");
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background(page)).toBe(LIGHT);

  const toggle = page.getByRole("button", { name: "Wissel tussen licht en donker" });
  await expect(async () => {
    await toggle.click();
    expect(await background(page)).toBe(DARK);
  }).toPass();
  await page.reload({ waitUntil: "commit" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.waitForLoadState("networkidle");
  expect(await background(page)).toBe(DARK);

  // Back to the system value, and following it again.
  await toggle.click();
  expect(await background(page)).toBe(LIGHT);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background(page)).toBe(DARK);
  expect(errors).toEqual([]);
});
