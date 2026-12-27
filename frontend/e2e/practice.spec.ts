import { expect, type Page, test } from "@playwright/test";

async function startRound(page: Page, size: number) {
  await page.goto(`/practice?size=${size}`);
  await page.getByRole("button", { name: "Start de ronde" }).click();
  await expect(page).toHaveURL(/\/rounds\/[0-9a-f-]+$/);
  // The address changes before the question is on the screen, and keys only work from then on.
  await expect(page.getByRole("button", { name: /Toon uitleg/ })).toBeVisible();
}

test("practise, continue after a refresh, see the result and repeat the difficult question", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await startRound(page, 2);
  await expect(page.getByText("1 van 2", { exact: true })).toBeVisible();

  // The browser must not receive the explanation before the candidate asks for it.
  expect(await (await page.request.get(page.url())).text()).not.toContain("blocks");

  await page.keyboard.press("Space");
  await expect(page.getByRole("region", { name: "Uitleg" })).toBeVisible();
  expect(await (await page.request.get(page.url())).text()).toContain("blocks");
  await page.getByLabel("Notitie voor jezelf").fill("Nog eens 1 keer nalezen");
  await page.getByRole("button", { name: /Opnieuw/ }).click();
  await expect(page.getByText("2 van 2", { exact: true })).toBeVisible();

  const second = await page.getByRole("heading", { level: 1 }).textContent();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(second!);

  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  await expect(page.getByRole("region", { name: "Uitleg" })).toBeFocused();
  await page.keyboard.press("3");

  await expect(page).toHaveURL(/\/result$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Eén vraag om nog eens te oefenen.");
  await expect(page.getByText("Nog eens 1 keer nalezen")).toBeVisible();

  await page.getByRole("button", { name: "Oefen de lastige vraag opnieuw" }).click();
  await expect(page.getByText("1 van 1", { exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: /Makkelijk/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alles zat goed.");

  expect(errors).toEqual([]);
});

test("an open round is offered again and can be stopped", async ({ page }) => {
  await startRound(page, 3);

  await page.goto("/practice");
  await expect(page.getByText("Er loopt nog een oefenronde.")).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Verder oefenen" }).click();

  await page.getByRole("button", { name: "Stop ronde" }).click();
  await page.getByRole("button", { name: "Ja, stop de ronde" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ronde gestopt.");

  await page.goto("/");
  await expect(page.getByRole("link", { name: "Kies je vragen" })).toBeVisible();
});

test("an unknown round gives a clear page", async ({ page }) => {
  await page.goto("/rounds/00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("Deze pagina staat niet op het bord.")).toBeVisible();
});

test("the question and explanation fit on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await startRound(page, 1);
  await page.getByRole("button", { name: /Toon uitleg/ }).click();
  await expect(page.getByRole("button", { name: /Makkelijk/ })).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: /Goed/ }).click();
  await expect(page).toHaveURL(/\/result$/);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`opening the explanation with motion "${reducedMotion}"`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await startRound(page, 1);
    // Records whether the explanation is there at the moment the browser captures the new state.
    await page.evaluate(() => {
      const original = document.startViewTransition.bind(document);
      const captured: boolean[] = [];
      Object.assign(window, { captured });
      document.startViewTransition = (update) => {
        const transition = original(update);
        transition.updateCallbackDone.then(() => captured.push(!!document.querySelector("section")));
        return transition;
      };
    });
    await page.keyboard.press("Space");
    await expect(page.getByRole("region", { name: "Uitleg" })).toBeVisible();
    await page.waitForTimeout(300);
    const captured = await page.evaluate(() => (window as unknown as { captured: boolean[] }).captured);
    expect(captured).toEqual(reducedMotion === "reduce" ? [] : [true]);

    await page.getByRole("button", { name: /Goed/ }).click();
    await expect(page).toHaveURL(/\/result$/);
  });
}
