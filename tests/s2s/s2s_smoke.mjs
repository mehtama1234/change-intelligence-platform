// Playwright smoke test for the /s2s/ pages served by server.mjs.
// Run: PORT=8780 node server.mjs, then
//   S2S_BASE=http://127.0.0.1:8780 node tests/s2s/s2s_smoke.mjs
// (add S2S_CHROMIUM=/path/to/chromium to use a preinstalled browser)
// Checks each page at 1440 and 390 under the CSP header server.mjs sends:
// 0 console errors, no sideways scroll, no HTML text under 13px, and the four
// panel states (loading, error + retry, empty, populated) on GET /api/coverage.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.S2S_BASE || 'http://127.0.0.1:8780';
const SHOTS = process.env.S2S_SHOTS || '';
const PAGES = ['/s2s/', '/s2s/ask.html', '/s2s/watchlist.html', '/s2s/pilot.html', '/s2s/evidence.html'];
const WIDTHS = [1440, 390];
let failures = 0;
const fail = (m) => { failures++; console.error('FAIL ' + m); };

// S2S_CHROMIUM points at a preinstalled browser when the repo's Playwright build has none.
const browser = await chromium.launch(process.env.S2S_CHROMIUM ? { executablePath: process.env.S2S_CHROMIUM } : {});
try {
  for (const w of WIDTHS) {
    for (const path of PAGES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      const resp = await page.goto(BASE + path, { waitUntil: 'networkidle' });
      if (!/style-src 'self'/.test(resp.headers()['content-security-policy'] || '')) fail(`${path} no CSP header`);
      await page.waitForFunction(() => [...document.querySelectorAll('.panel, #hero')].every((p) => ['populated', 'empty', 'error'].includes(p.getAttribute('data-state'))));
      const states = await page.$$eval('.panel, #hero', (ps) => ps.map((p) => p.id + ':' + p.getAttribute('data-state')));
      if (states.some((s) => !/populated|empty/.test(s))) fail(`${path}@${w} states ${states}`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (sw > 0) fail(`${path}@${w} sideways scroll ${sw}px`);
      const small = await page.$$eval('body *', (els) => els.filter((e) => e.childElementCount === 0 && e.textContent.trim() && e.getClientRects().length && e.namespaceURI !== 'http://www.w3.org/2000/svg' && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 30)));
      if (small.length) fail(`${path}@${w} text under 13px: ${small.slice(0, 5)}`);
      const inline = await page.$$eval('[style], style', (els) => els.length);
      if (inline) fail(`${path}@${w} ${inline} inline style attributes or blocks`);
      if (errors.length) fail(`${path}@${w} console errors: ${errors.join(' | ')}`);
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${path.replace(/\W+/g, '_')}-${w}.png`, fullPage: true }); }
      console.log(`ok ${path} @${w} ${states.join(' ')}`);
      await ctx.close();
    }
  }

  // The four states, driven by the real endpoint: delayed, failed, retried, empty.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const Q = '**/api/coverage';
  let release;
  const gate = new Promise((r) => { release = r; });
  await page.route(Q, async (route) => { await gate; await route.fulfill({ status: 500, body: 'down' }); });
  await page.goto(BASE + '/s2s/');
  await page.locator('#coverage .state.loading').waitFor({ state: 'visible' });
  console.log('ok state loading');
  release();
  await page.locator('#coverage .state.error').waitFor({ state: 'visible' });
  console.log('ok state error');
  await page.unroute(Q);
  await page.click('#coverage .state.error button');
  await page.locator('#coverage[data-state=populated] .body').waitFor({ state: 'visible' });
  console.log('ok state populated after retry');
  await page.route(Q, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ schemaVersion: 'coverage-read-model-v1', repositories: [] }) }));
  await page.reload();
  await page.locator('#coverage .state.empty').waitFor({ state: 'visible' });
  console.log('ok state empty');
  if (errors.length) fail('state run page errors: ' + errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
if (failures) { console.error(failures + ' failure(s)'); process.exit(1); }
console.log('s2s smoke: all checks passed');
