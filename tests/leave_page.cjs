// Progress made just before the player goes to another page is still there when the game is opened in a new tab.
// Usage: node tests/leave_page.cjs (LR_BUILD: another built index.html). Synthetic profile only.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { chromium } = require('playwright');
const html = readFileSync(process.env.LR_BUILD || require('node:path').join(__dirname, '..', 'dist', 'lantern-of-reason', 'index.html'));
const server = createServer((req, res) => { res.writeHead(req.url === '/' ? 200 : 404, { 'Content-Type': 'text/html;charset=utf-8' }).end(req.url === '/' ? html : ''); });
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const at = host => `http://${host}:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const a = await ctx.newPage();
    await a.goto(at('localhost'));
    await a.click('#newBtn'); await a.fill('#nameIn', 'Synthetic Leaver'); await a.click('#nameGo');
    await a.locator('#introNext').waitFor();
    await a.evaluate(other => { __LR.S.flags.leaveTest = true; location.href = other; }, at('127.0.0.1') + 'elsewhere');
    await a.waitForURL('**/elsewhere'); await a.close();
    const b = await ctx.newPage();
    await b.goto(at('localhost'));
    assert.equal(await b.evaluate(() => JSON.parse(localStorage.getItem('lantern.save.v1')).flags.leaveTest), true);
    console.log('PASS progress made just before leaving the page is kept.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
