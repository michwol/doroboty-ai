import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { initialState, transition } from "../../src/features/prototype/model";
import { MAX_IMPORT_BYTES, serializeState } from "../../src/features/prototype/storage";

const stageAction = {
  type: "stage",
  applicationId: "application-example",
  stage: "reviewed",
  note: "Sprawdzono próbkę projektu.",
} as const;

function scenarioBeforeReview(targetSize: number) {
  const state = initialState();
  state.activePersonId = "employer-brightlabs";
  const template = state.jobs[0];
  for (let n = 0; n < 180; n++) {
    const id = "release-test-" + n;
    state.jobs.push({ ...template, id, slug: id });
  }
  const reviewed = transition(state, stageAction);
  let remaining = targetSize - Buffer.byteLength(serializeState(reviewed));
  for (const job of state.jobs) {
    const count = Math.min(12000 - job.description.length, remaining);
    job.description += "a".repeat(count);
    remaining -= count;
    if (!remaining) break;
  }
  expect(remaining).toBe(0);
  return Buffer.from(serializeState(state));
}

async function importScenario(page: Page, buffer: Buffer) {
  await page.getByLabel("Importuj plik scenariusza").setInputFiles({
    name: "syntetyczny-scenariusz.json",
    mimeType: "application/json",
    buffer,
  });
  await page.getByRole("button", { name: "Importuj", exact: true }).click();
}

for (const offset of [-1, 0, 1]) {
  test(`recruiter stage at 2 MB offset ${offset} survives export, import and reload`, async ({
    page,
  }) => {
    const targetSize = MAX_IMPORT_BYTES + offset;
    const before = scenarioBeforeReview(targetSize);
    await page.goto("/#/auth/sign-in");
    await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
    await page.goto("/#/app/settings");
    await importScenario(page, before);
    await expect(page.getByText("Dane zostały zaimportowane.")).toBeVisible();
    await page.goto("/#/app/kandydaci/application-example");
    const note = page.getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)");
    const review = page.getByRole("button", { name: "W przeglądzie", exact: true });
    await note.fill(stageAction.note);
    await review.click();
    if (offset > 0) {
      await expect(page.getByRole("alert")).toContainText("przekroczyłby limit 2 MB");
      await expect(note).toHaveValue(stageAction.note);
      await expect(review).toBeVisible();
    } else {
      await expect(page.getByText(stageAction.note, { exact: true })).toBeVisible();
    }
    await page.goto("/#/app/settings");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Eksportuj dane" }).click();
    const exported = await readFile((await (await download).path())!);
    if (offset > 0) expect(exported.equals(before)).toBe(true);
    else expect(exported.byteLength).toBe(targetSize);
    const record = JSON.parse(exported.toString()).applications[0];
    expect(record.stage).toBe(offset > 0 ? "submitted" : "reviewed");
    await page.getByRole("button", { name: "Resetuj scenariusz", exact: true }).click();
    await page.getByRole("button", { name: "Resetuj", exact: true }).click();
    // Reset returns the scenario to its unauthenticated persona.
    await page.goto("/#/auth/sign-in");
    await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
    await page.goto("/#/app/settings");
    await importScenario(page, exported);
    await expect(page.getByText("Dane zostały zaimportowane.")).toBeVisible();
    await page.reload();
    await page.goto("/#/app/kandydaci/application-example");
    await expect(review).toHaveCount(offset > 0 ? 1 : 0);
    await expect(page.getByText(stageAction.note, { exact: true })).toHaveCount(offset > 0 ? 0 : 1);
  });
}

test("a compact import that expands beyond the export limit preserves the previous scenario", async ({
  page,
}) => {
  const before = JSON.parse(scenarioBeforeReview(MAX_IMPORT_BYTES).toString());
  before.people[0].bio += "ą".repeat(150);
  const compact = Buffer.from(JSON.stringify(before));
  expect(compact.length).toBeLessThan(MAX_IMPORT_BYTES);
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska" }).click();
  await page.goto("/#/app/settings");
  await importScenario(page, compact);
  await expect(page.getByRole("alert")).toContainText("przekroczyłby limit 2 MB");
  await page.reload();
  await page.goto("/#/app/profil");
  await expect(page.getByLabel("Imię i nazwisko")).toHaveValue("Anna Kowalska");
});

test("failed browser write preserves the recruiter note for retry", async ({ page }) => {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska" }).click();
  await page.goto("/#/app/kandydaci/application-example");
  const note = page.getByLabel("Notatka rekrutacyjna (widoczna pracodawcy)");
  await note.fill(stageAction.note);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = write;
      throw new DOMException("Test quota", "QuotaExceededError");
    };
  });
  const review = page.getByRole("button", { name: "W przeglądzie", exact: true });
  await review.click();
  await expect(page.getByRole("alert")).toContainText("Zmiana nie została zapisana");
  await expect(note).toHaveValue(stageAction.note);
  await review.click();
  await page.reload();
  await expect(page.getByText(stageAction.note, { exact: true })).toBeVisible();
  await expect(review).toHaveCount(0);
});
