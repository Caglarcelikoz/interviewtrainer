import { expect, type Page, test } from "@playwright/test";

const CONCERT = "Ontwerp ticketverkoop voor een uitverkocht concert.";

const choose = (page: Page, name: string | RegExp) =>
  page.getByRole("group", { name: "Wat voeg je toe?" }).getByRole("button", { name }).click();

test("build up a case, also when it is enlarged", async ({ page }) => {
  await page.goto("/system-design");
  await page.getByRole("link", { name: CONCERT, exact: true }).click();
  const board = page.getByRole("img", { name: /^Ontwerp, stap/ });
  await expect(board).toHaveAccessibleName(/stap 1 van 5/);
  await expect(board).not.toContainText("Redis");

  await page.getByRole("button", { name: /^2\. / }).click();
  await expect(board).toContainText("Redis");

  await page.getByRole("button", { name: "Vergroot het diagram" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^4\. / }).click();
  await page.keyboard.press("Escape");
  await expect(board).toHaveAccessibleName(/stap 4 van 5/);
});

test("design a case yourself: only the first choice counts and later blocks stay hidden", async ({ page }) => {
  const decisions = await readDecisions(page);
  await page.getByRole("link", { name: "Ontwerp het eerst zelf" }).click();
  const board = page.getByRole("img", { name: /^Je ontwerp tot nu toe/ });
  await expect(board).toBeVisible();
  await expect(board).not.toContainText("Redis");

  await choose(page, decisions[0]!.alternatives[0]!.label);
  await expect(page.getByText("Kies nog eens.")).toBeVisible();
  await expect(board).not.toContainText("Redis");
  await choose(page, decisions[0]!.answer);
  await expect(board).toContainText("Redis");

  for (const { answer } of decisions.slice(1)) {
    await page.getByRole("button", { name: "Volgende keuze" }).click();
    await choose(page, answer);
  }
  await page.getByRole("button", { name: "Bekijk het resultaat" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3 van 4 meteen goed");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  await page.getByRole("button", { name: "Opnieuw oefenen" }).click();
  await expect(page.getByText("Keuze 1 van 4")).toBeVisible();
});

test("design before the explanation in a round, then rate it", async ({ page }) => {
  await page.goto("/practice?mode=RANDOM&size=1&tag=classic-case");
  await page.getByRole("button", { name: "Start de ronde" }).click();
  await page.getByRole("link", { name: "Ontwerp zelf" }).click();
  await expect(page.getByText(/^Keuze 1 van/)).toBeVisible();
  await page.getByRole("link", { name: "Terug naar de oefenronde" }).click();

  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  await page.getByRole("button", { name: "Vergroot het diagram" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // A rating key must not reach the round behind the dialog.
  await page.keyboard.press("3");
  await page.waitForTimeout(500);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("3");
  await expect(page).toHaveURL(/\/result$/);
});

test("the base diagram can be designed without the backend data, also on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/system-design/oefenen/basis");
  await choose(page, "Load balancer en extra API-instances");
  await expect(page.getByText("Nieuw: Load balancer")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("go on with another situation after a base diagram", async ({ page }) => {
  await page.goto("/system-design");
  await page.getByRole("link", { name: "Interne HR-app" }).click();
  for (const answer of [/^Index op/, /^De identity provider/, /^Jobtabel/, /^Back-up met alle/]) {
    await choose(page, answer);
    await page.getByRole("button", { name: /^(Volgende keuze|Bekijk het resultaat)$/ }).click();
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4 van 4 meteen goed");
  await page.getByRole("link", { name: "Andere situatie" }).click();
  await expect(page.getByText("Keuze 1 van 4")).toBeVisible();
  await expect(page.getByText("Interne HR-app")).toHaveCount(0);
});

test("a question without a design exercise says so", async ({ page }) => {
  await page.goto("/questions?q=strict+mode");
  await page.getByRole("button", { name: /Strict Mode/ }).click();
  await page.getByRole("link", { name: "Open op een eigen pagina" }).click();
  await expect(page).toHaveURL(/\/questions\/[0-9a-f-]+$/);
  await page.goto(page.url().replace("/questions/", "/system-design/oefenen/"));
  await expect(page.getByText("Voor deze vraag is er geen ontwerpoefening.")).toBeVisible();
});

type Decision = { answer: string; alternatives: { label: string }[] };

/** Opens the concert case and reads its decisions from the seed file. */
async function readDecisions(page: Page): Promise<Decision[]> {
  const { readFile } = await import("node:fs/promises");
  const lines = (await readFile("../seed/sample/questions.jsonl", "utf8")).split("\n").filter(Boolean);
  const question = lines.map((line) => JSON.parse(line)).find(({ question }) => question === CONCERT);
  await page.goto("/system-design");
  await page.getByRole("link", { name: CONCERT, exact: true }).click();
  return question.diagram.steps.slice(1).map((step: { decision: Decision }) => step.decision);
}
