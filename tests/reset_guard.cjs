// v0.8.8: from the Playtest Hub's reset-guard candidate (Codex, on b372ecc), kept as written; reads LR_BUILD or dist.
// Usage: node tests/reset_guard.cjs (set PLAYWRIGHT_BROWSERS_PATH on Jason's PC). Synthetic profile only.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { chromium } = require(process.env.LANTERN_HELPER || 'playwright');
const html = readFileSync(process.env.LR_BUILD || require('node:path').join(__dirname, '..', 'dist', 'lantern-of-reason', 'index.html'));
const keys = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1'];
const snapshot = page => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), keys);
const expectVisible = (page, selector) => page.locator(selector).waitFor({ timeout: 5000 });
const server = createServer((req, res) => {
  if (req.url === '/') res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }).end(html);
  else res.writeHead(404).end();
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = process.env.LANTERN_MOUNTED || 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    browser = await chromium.launch();
    const ctx = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
    const errors = [];
    const a = await ctx.newPage();
    a.on('pageerror', e => errors.push(e.message));
    await a.goto(base);
    await a.click('#newBtn');
    assert.equal(await a.locator('#nameGo').textContent(), 'Begin');
    await a.fill('#nameIn', 'Synthetic First');
    await a.click('#nameGo');
    await expectVisible(a, '#introNext');
    const fresh = await snapshot(a);
    assert.equal(JSON.parse(fresh[0]).name, 'Synthetic First');
    assert.equal(fresh[1], null);
    assert.equal(JSON.parse(fresh[3]).seed, JSON.parse(fresh[0]).seed);
    console.log('PASS new profile creates a campaign and Mission 1 starting point.');

    await a.evaluate(keys => {
      const s = JSON.parse(localStorage.getItem(keys[0]));
      localStorage.setItem(keys[1], JSON.stringify({ ...s, name: 'Synthetic Older' }));
      localStorage.setItem(keys[2], JSON.stringify({ ...s, replay: 1 }));
      localStorage.setItem(keys[0], JSON.stringify({ ...s, done: true, ending: 'clear' }));
    }, keys);
    const b = await ctx.newPage();
    b.on('pageerror', e => errors.push(e.message));
    await b.goto(base);
    await a.reload();
    await a.click('#continueBtn');
    await expectVisible(a, '#endAgain');
    const before = await snapshot(b);
    await a.click('#endAgain');
    assert.equal(await a.locator('#nameGo').textContent(), 'Start new campaign');
    assert.deepEqual(await snapshot(b), before);
    await a.click('#nameCancel');
    await expectVisible(a, '#endAgain');
    assert.deepEqual(await snapshot(b), before);
    console.log('PASS opening and cancelling restart keeps the ending and exact campaign, backup, replay and mission-start bytes.');

    await a.click('#endAgain');
    const updated = await b.evaluate(keys => {
      const saved = JSON.parse(localStorage.getItem(keys[0]));
      saved.name = 'Synthetic Newer';
      localStorage.setItem(keys[0], JSON.stringify(saved));
      return keys.map(key => localStorage.getItem(key));
    }, keys);
    await a.click('#nameGo');
    await expectVisible(a, '#newGameError');
    assert.match(await a.locator('#newGameError').textContent(), /another tab/);
    assert.deepEqual(await snapshot(b), updated);
    await a.click('#nameCancel');
    await a.click('#endAgain');
    assert.equal(await a.locator('#nameGo').isVisible(), false);
    assert.deepEqual(await snapshot(b), updated);
    console.log('PASS a newer save blocks restart both during confirmation and from an ending already stale.');

    await b.click('#settingsBtn');
    const request = b.waitForEvent('download');
    await b.click('#downloadBackup');
    const backup = await request;
    const downloadPath = await backup.path();
    const bundle = JSON.parse(readFileSync(downloadPath, 'utf8'));
    assert.equal(bundle.campaign.name, 'Synthetic Newer');
    assert.equal(bundle.previous.name, 'Synthetic Older');
    assert.equal(bundle.replay.replay, 1);
    await b.click('#modalClose');

    await a.reload();
    await a.click('#continueBtn');
    await a.click('#endAgain');
    await a.fill('#nameIn', 'Synthetic Restart');
    await a.evaluate(key => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key) {
          Storage.prototype.setItem = original;
          throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
        }
        return original.call(this, name, value);
      };
    }, keys[3]);
    await a.click('#nameGo');
    await expectVisible(a, '#newGameError');
    assert.match(await a.locator('#newGameError').textContent(), /existing progress was kept/);
    assert.deepEqual(await snapshot(b), updated);
    assert.equal(await b.evaluate(() => localStorage.getItem('lantern.restore.recovery.v1')), null);
    console.log('PASS failure after replacing the main slot rolls back all four previous values byte for byte.');

    await a.click('#nameGo');
    await expectVisible(a, '#introNext');
    const after = await snapshot(a);
    assert.equal(JSON.parse(after[0]).name, 'Synthetic Restar');
    assert.equal(after[1], updated[0]);
    assert.equal(after[2], null);
    assert.equal(JSON.parse(after[3]).seed, JSON.parse(after[0]).seed);
    console.log('PASS confirmed fresh campaign retains the previous primary in the rolling backup and sets the new mission start.');

    await b.click('#settingsBtn');
    await b.setInputFiles('#backupFile', {name: 'synthetic-lantern.json', mimeType: 'application/json', buffer: readFileSync(downloadPath)});
    await expectVisible(b, '#restoreBackupGo');
    b.once('dialog', async dialog => { await dialog.accept(); });
    await b.click('#restoreBackupGo');
    await b.getByText('Backup restored.').first().waitFor({ state: 'attached', timeout: 5000 }); // Continue is already there from before the restore
    await expectVisible(b, '#continueBtn');
    const restored = await snapshot(b);
    assert.deepEqual(restored.map(raw => JSON.parse(raw)), [bundle.campaign, bundle.previous, bundle.replay, bundle.starts]);
    assert.deepEqual(errors, []);
    console.log('PASS downloaded format 2 backup previews and restores its campaign, backup, replay and mission starts.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });