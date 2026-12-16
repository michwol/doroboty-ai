// Run with the previous release's built dist directory as the sole argument.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

if (!process.argv[2]) throw new Error("Provide the dist directory built from commit 81682a8.");
const previous = path.resolve(process.argv[2]);
const current = path.resolve("dist");
assert.notEqual(previous, current);
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
async function serve(outDir, port) {
  return preview({
    configFile: false,
    build: { outDir },
    logLevel: "error",
    preview: { host: "127.0.0.1", port, strictPort: true },
  });
}
async function download(page, link) {
  const pending = page.waitForEvent("download");
  await link.click();
  return readFile(await (await pending).path());
}
async function select(page, name) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako " + name, exact: true }).click();
}
async function verifyAttachment(page) {
  await page.goto("/#/app/kandydaci/application-example");
  await page.getByRole("tab", { name: "Karta projektu" }).click();
  const bytes = await download(
    page,
    page.getByRole("link", { name: /Pobierz załącznik próbka.png/ }),
  );
  assert.deepEqual(bytes, png);
}
const browser = await chromium.launch();
let server;
try {
  server = await serve(current, 0);
  const { port } = server.httpServer.address();
  const baseURL = "http://127.0.0.1:" + port;
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await select(page, "Marek Nowak");
  await page.goto("/#/app/aplikacje/application-example/wyslano");
  await page.getByRole("button", { name: "Wypełnij przykładowym projektem AI" }).click();
  await page.getByLabel("Załącznik nie zawiera danych poufnych").check();
  await page
    .getByLabel("Wybierz plik (PDF")
    .setInputFiles({ name: "próbka.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Dołącz Kartę do aplikacji" }).click();
  await expect(page.getByRole("tab", { name: "Karta projektu" })).toBeVisible();
  await select(page, "Karolina Wiśniewska");
  await verifyAttachment(page);
  await page.goto("/#/app/settings");
  const backup = await download(page, page.getByRole("button", { name: "Eksportuj dane" }));

  await server.close();
  server = await serve(previous, port);
  await page.reload();
  await select(page, "Anna Kowalska");
  const legacyPersona = await page.evaluate(
    () => JSON.parse(localStorage.getItem("doroboty.prototype.v1")).activePersonId,
  );
  assert.equal(legacyPersona, "candidate-anna");

  await server.close();
  server = await serve(current, port);
  await page.reload();
  await verifyAttachment(page);
  await page.goto("/#/app/settings");
  assert.deepEqual(
    await download(page, page.getByRole("button", { name: "Eksportuj dane" })),
    backup,
  );

  const recovery = await browser.newContext({ baseURL });
  const copy = await recovery.newPage();
  await select(copy, "Karolina Wiśniewska");
  await copy.goto("/#/app/settings");
  await copy
    .getByLabel("Importuj plik scenariusza")
    .setInputFiles({ name: "kopia.json", mimeType: "application/json", buffer: backup });
  await copy.getByRole("button", { name: "Importuj", exact: true }).click();
  await expect(copy.getByText("Dane zostały zaimportowane.")).toBeVisible();
  await copy.reload();
  await verifyAttachment(copy);
  await copy.goto("/#/app/settings");
  assert.deepEqual(
    await download(copy, copy.getByRole("button", { name: "Eksportuj dane" })),
    backup,
  );
  console.log(
    "Rollback rehearsal passed: legacy persona write, complete export equality, isolated JSON restore and identical PNG bytes.",
  );
} finally {
  await browser.close();
  await server?.close();
}
