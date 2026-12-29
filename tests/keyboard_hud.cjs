// v0.8.8: from the Playtest Hub's keyboard-HUD candidate (Codex, on b372ecc), kept as written; reads LR_BUILD or dist.
// Usage: node tests/keyboard_hud.cjs (--baseline needs the Hub's previous candidate). Synthetic profile only.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { setTimeout: pause } = require("node:timers/promises");
const { chromium } = require("playwright");

const parentHash = "73453cefd8c62c500a51dd66cf6bc65a243918762e42ea668be910fd72eda3cc";
const parent = path.resolve(__dirname, "../..", "previews/lantern-of-reason-reset-guard-b372ecc/index.html");
const build = process.env.LR_BUILD || path.join(__dirname, "..", "dist", "lantern-of-reason", "index.html");
const baseline = process.argv.includes("--baseline");

async function focusByTab(page, id) {
  for (let step = 0; step < 24; step++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement.id) === id) return;
  }
  throw new Error("Tab did not reach #" + id);
}

async function visible(page, selector) {
  await page.locator(selector).first().waitFor({ state: "visible" });
}

async function exitWelcome(page) {
  const deadline = performance.now() + 8000;
  while (await page.locator("#dlg.open").isVisible()) {
    assert(performance.now() < deadline, "Welcome dialogue did not close");
    const next = page.locator('#dlgChoices button[data-cid="_cont"], #dlgNext:not([hidden])').first();
    if (await next.isVisible() && await next.isEnabled()) await next.press("Enter");
    else await page.keyboard.press("Enter");
    await pause(80);
  }
}

async function testModal(page, button, heading) {
  for (const key of ["Enter", "Space"]) {
    await focusByTab(page, button);
    await page.keyboard.press(key);
    const title = page.locator("#modal.open h2").first();
    await visible(page, "#modal.open h2");
    assert.match(await title.innerText(), heading);
    await page.keyboard.press("Escape");
    await page.locator("#modal.open").waitFor({ state: "hidden" });
    console.log("PASS", key, "activates #" + button);
  }
}

async function main() {
  if (baseline) assert.equal(createHash("sha256").update(await fs.readFile(parent)).digest("hex"), parentHash);   // only the baseline run needs the Hub's previous candidate
  const selected = baseline ? parent : build;
  console.log(baseline ? "Previous candidate" : "Keyboard HUD candidate", createHash("sha256").update(await fs.readFile(selected)).digest("hex"));
  const browser = await chromium.launch({ timeout: 15_000 });
  try {
    const profile = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    await profile.addInitScript(() => {
      localStorage.setItem("lantern.settings.v1", JSON.stringify({ instant: true, sound: 0, music: 0, text: "m", reduced: false, left: false }));
    });
    const page = await profile.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.setDefaultTimeout(7000);
    await page.goto(pathToFileURL(selected).href);
    await visible(page, "#academyBtn"); // the title is hidden for its first moment, and Tab finds nothing then
    await focusByTab(page, "academyBtn");
    await page.keyboard.press("Enter");
    await page.locator("#nameIn").fill("Synthetic Avery");
    await page.locator("#nameIn").press("Enter");
    // Registration may still be waiting for another tab's save lock.
    await page.waitForFunction(() => window.__LR.screen === "intro");
    for (let step = 0; step < 4 && await page.evaluate(() => window.__LR.screen === "intro"); step++) {
      await page.keyboard.press("Enter");
    }
    await page.waitForFunction(() => window.__LR.screen === "world");
    await visible(page, "#dlg.open");
    await exitWelcome(page);

    if (baseline) {
      await focusByTab(page, "mapBtn");
      await page.keyboard.press("Enter");
      assert(!(await page.locator(".acmap").isVisible()), "Previous candidate already opens the map with Enter");
      assert.deepEqual(errors, []);
      console.log("REPRODUCED: Enter on the tab-focused Academy Map is consumed by the world interaction handler.");
      return;
    }

    await testModal(page, "mapBtn", /Map of the Academy/);
    await testModal(page, "journalBtn", /album/i);
    await testModal(page, "menuBtn", /Settings/);

    for (const key of ["Enter", "Space"]) {
      await focusByTab(page, "lanternBtn");
      await page.keyboard.press(key);
      const raised = key === "Enter";
      assert.equal(await page.evaluate(() => window.__LR.lantern()), raised);
      assert.equal(await page.locator("#lanternBtn").evaluate(el => el.classList.contains("raised")), raised);
      console.log("PASS", key, "toggles the focused lantern once");
    }

    await focusByTab(page, "mapBtn");
    await page.keyboard.press("Enter");
    await visible(page, "#modal.open [data-go='socrates']");
    await page.locator("#modal.open [data-go='socrates']").press("Enter");
    await page.locator("#modal.open").waitFor({ state: "hidden" });
    await page.waitForFunction(() => window.__LR.pos()[0] === 5 && window.__LR.pos()[1] === 12);
    console.log("PASS keyboard selects a Map destination");

    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press("l");
    assert(await page.evaluate(() => window.__LR.lantern()), "L still raises the lantern");
    await page.keyboard.press("l");
    assert(!(await page.evaluate(() => window.__LR.lantern())), "L still lowers the lantern");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("e");
    await visible(page, "#dlg.open");
    assert.match(await page.evaluate(() => window.__LR.D.id), /^ac\.soc\./);
    console.log("PASS world shortcuts still work with no button focused");
    assert.deepEqual(errors, []);
    console.log("PASS no browser errors with the disposable synthetic Academy profile");
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
