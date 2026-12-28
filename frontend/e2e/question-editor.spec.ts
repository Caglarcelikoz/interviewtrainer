import { expect, type Page, test } from "@playwright/test";

const PROMPT = "Wat doet useDeferredValue?";

async function openEditor(page: Page, prompt: string) {
  await page.goto(`/questions?${new URLSearchParams({ q: prompt })}`);
  await page.getByRole("button", { name: prompt }).click();
  await page.getByRole("link", { name: "Pas aan" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vraag aanpassen");
}

test("write a question, make it a favourite, practise it and archive it", async ({ page }) => {
  await page.goto("/questions");
  await page.getByRole("link", { name: "Nieuwe vraag" }).click();
  await page.getByRole("textbox", { name: "Vraag", exact: true }).fill(PROMPT);
  await page.getByLabel("Onderwerp").selectOption({ label: "React" });
  await page.getByLabel("Blok 1, soort").selectOption({ label: "Begrip" });
  await page.getByLabel("Blok 1, begrip").fill("Uitgesteld");
  await page.getByLabel("Blok 1, inhoud").fill("React toont eerst de oude waarde.");
  await page.getByRole("button", { name: "Blok toevoegen" }).click();
  await expect(page.getByLabel("Blok 2, inhoud")).toBeFocused();
  await page.keyboard.type("Eerst dit.");
  await page.getByRole("button", { name: "Blok 2 omhoog" }).click();
  await expect(page.getByRole("button", { name: "Blok 1 omhoog" })).toBeFocused();
  await expect(page.getByLabel("Blok 1, inhoud")).toHaveValue("Eerst dit.");
  await expect(page.getByRole("region", { name: "Voorbeeld" }).locator("dt")).toHaveText("Uitgesteld");

  await page.getByRole("button", { name: "Bewaar de vraag" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(PROMPT);
  await page.getByRole("button", { name: "Favoriet" }).click();
  await expect(page.getByRole("button", { name: "Favoriet" })).toHaveAttribute("aria-pressed", "true");

  await page.goto("/practice?favorites=true");
  await expect(page.getByText("Er is maar 1 vraag beschikbaar")).toBeVisible();

  await page.goto("/questions");
  await expect(page.getByText("49 vragen", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Favorieten" }).click();
  await expect(page.locator(".question-row")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Selectie" }).locator("[aria-current]")).toHaveText("Favorieten");
  await page.locator(".question-row").click();
  await page.getByRole("link", { name: "Open op een eigen pagina" }).click();
  await page.getByRole("button", { name: "Archiveer" }).click();
  await expect(page.getByText("Deze vraag staat in je archief.")).toBeVisible();

  await page.getByRole("link", { name: "Vragen", exact: true }).click();
  await expect(page.getByText("48 vragen", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Archief" }).click();
  await expect(page.locator(".question-row")).toHaveCount(1);
  await expect(page.locator(".question-row")).toContainText(PROMPT);

  await page.locator(".question-row").click();
  await page.getByRole("button", { name: "Verwijder" }).click();
  await page.getByRole("button", { name: "Behoud de vraag" }).click();
  await expect(page.locator(".question-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Verwijder" }).click();
  await page.getByRole("button", { name: "Verwijder definitief" }).click();
  await expect(page.getByText("Je archief is leeg.")).toBeVisible();
});

test("deleting from the page of a question goes back to the list", async ({ page }) => {
  await page.goto("/questions/new");
  await page.getByRole("textbox", { name: "Vraag", exact: true }).fill("Weg ermee?");
  await page.getByLabel("Blok 1, inhoud").fill("Ja");
  await page.getByRole("button", { name: "Bewaar de vraag" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Weg ermee?");
  await page.getByRole("button", { name: "Verwijder" }).click();
  await page.getByRole("button", { name: "Verwijder definitief" }).click();
  await expect(page).toHaveURL(/\/questions$/);
  await expect(page.getByText("48 vragen", { exact: true })).toBeVisible();
});

test("leaving with unsaved text asks first", async ({ page }) => {
  await page.goto("/questions/new");
  await page.getByRole("textbox", { name: "Vraag", exact: true }).fill("Half af");
  await page.getByRole("link", { name: "Oefenen" }).click();
  await page.getByRole("button", { name: "Verder schrijven" }).click();
  await expect(page.getByRole("textbox", { name: "Vraag", exact: true })).toHaveValue("Half af");

  await page.getByRole("link", { name: "Oefenen" }).click();
  await page.getByRole("button", { name: "Weggaan zonder bewaren" }).click();
  await expect(page).toHaveURL(/\/practice$/);
});

test("two tabs that change the same question never lose text silently", async ({ context }) => {
  const prompt = "Waarom lijkt een effect twee keer te starten in Strict Mode?";
  const [mine, other] = [await context.newPage(), await context.newPage()];
  await openEditor(mine, prompt);
  await openEditor(other, prompt);
  await other.getByLabel("Hint").fill("Uit het andere tabblad");
  await other.getByRole("button", { name: "Bewaar de vraag" }).click();
  await expect(other.getByText("Uit het andere tabblad")).toBeVisible();

  await mine.getByLabel("Hint").fill("Van mij");
  await mine.getByRole("button", { name: "Bewaar de vraag" }).click();
  await expect(mine.getByText("Deze vraag is intussen ergens anders gewijzigd")).toBeVisible();
  await expect(mine.getByLabel("Hint")).toHaveValue("Van mij");

  await mine.getByRole("button", { name: "Neem de andere versie over" }).click();
  await expect(mine.getByLabel("Hint")).toHaveValue("Uit het andere tabblad");
  await other.getByRole("link", { name: "Pas aan" }).click();
  await other.getByLabel("Hint").fill("Nog eens");
  await other.getByRole("button", { name: "Bewaar de vraag" }).click();
  await expect(other.getByText("Nog eens")).toBeVisible();

  await mine.getByLabel("Hint").fill("Toch van mij");
  await mine.getByRole("button", { name: "Bewaar de vraag" }).click();
  await mine.getByRole("button", { name: "Bewaar mijn versie toch" }).click();
  await expect(mine.getByRole("heading", { level: 1 })).toHaveText(prompt);
  await expect(mine.getByText("Toch van mij")).toBeVisible();
});
