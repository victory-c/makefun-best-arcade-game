// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { chromium } = await import(pathToFileURL(resolve(process.env.KILN_PLAYWRIGHT_MODULE)));
const browser = await chromium.launch({ executablePath: process.env.KILN_CHROME, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const baseURL = process.env.KILN_URL || 'http://127.0.0.1:8127';
const results = [];
for (const viewport of [{ width: 1200, height: 800 }, { width: 960, height: 640 }, { width: 1440, height: 900 }]) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    // A browser with storage disabled must still run and restart.
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked by test'); } });
  });
  await page.clock.install(); await page.goto(baseURL); await page.clock.runFor(100);
  const snap = () => page.evaluate(() => window.__kiln());
  const bounds = await page.locator('canvas').boundingBox();
  assert.ok(bounds.x >= 0 && bounds.y >= 0);
  assert.ok(bounds.x + bounds.width <= viewport.width + 1 && bounds.y + bounds.height <= viewport.height + 1);
  // First click starts without collecting. Second press engages the magnet.
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.clock.runFor(100); assert.equal((await snap()).mode, 'play');
  await page.keyboard.down('j'); await page.keyboard.down('d');
  await page.clock.runFor(1900); await page.keyboard.up('d');
  const loaded = await snap(); assert.ok(loaded.cargo > 0, 'Keyboard magnet catches');
  await page.keyboard.up('j'); await page.clock.runFor(1000);
  assert.ok((await snap()).score > 0, 'Keyboard release scores');
  const r = (await snap()).radius;
  await page.keyboard.down('s'); await page.clock.runFor(200); await page.keyboard.up('s');
  assert.ok((await snap()).radius > r);
  await page.keyboard.press('Space'); await page.clock.runFor(100);
  assert.ok((await snap()).dashCooldown > 2.5);
  await page.keyboard.press('Escape'); const t = (await snap()).time;
  await page.clock.runFor(1000); assert.equal((await snap()).time, t);
  await page.keyboard.press('Escape'); await page.clock.runFor(100);
  // Blur is a pause, not an unbounded simulation jump.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await snap()).paused, true);
  await page.clock.runFor(500); const blurredTime = (await snap()).time;
  await page.keyboard.press('p'); await page.clock.runFor(100);
  assert.ok((await snap()).time > blurredTime);
  // Measure rendered pixels, not just successful script loading.
  const pixels = await page.evaluate(() => {
    const c = document.querySelector('canvas').getContext('2d');
    const data = c.getImageData(0, 0, 1200, 800).data;
    let mint = 0, orange = 0, paper = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (g > 180 && b > 130 && r < 170) mint++;
      if (r > 200 && g > 110 && g < 210 && b < 130) orange++;
      if (r > 210 && g > 210 && b > 185) paper++;
    }
    return { mint, orange, paper };
  });
  assert.ok(pixels.mint > 200 && pixels.orange > 3000 && pixels.paper > 3000, JSON.stringify(pixels));
  assert.deepEqual(errors, []);
  results.push({ viewport, loaded: loaded.cargo, pixels, errors });
  await context.close();
}
// A real-time render run complements the deterministic accelerated-clock tests.
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.goto(baseURL); await page.keyboard.press('Enter'); await page.keyboard.down('j'); await page.keyboard.down('d');
const before = await page.evaluate(() => ({ ...window.__kiln(), now: performance.now() }));
await page.waitForTimeout(8000);
const after = await page.evaluate(() => ({ ...window.__kiln(), now: performance.now() }));
const fps = (after.frames - before.frames) / ((after.now - before.now) / 1000);
assert.ok(fps > 25, `Real-time rendering ${fps} fps`);
assert.ok(after.time > 7.5 && after.time < 9);
console.log(JSON.stringify({ viewportChecks: results, realTime: { fps: Math.round(fps * 10) / 10, seconds: after.time, cargo: after.cargo } }, null, 2));
await browser.close();
