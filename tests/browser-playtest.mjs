// SPDX-License-Identifier: MIT
// Development-only: point KILN_PLAYWRIGHT_MODULE at a Playwright installation.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.KILN_PLAYWRIGHT_MODULE;
if (!modulePath) throw new Error('Set KILN_PLAYWRIGHT_MODULE to playwright/index.mjs');
const { chromium } = await import(pathToFileURL(resolve(modulePath)));
const browser = await chromium.launch({ headless: true, executablePath: process.env.KILN_CHROME,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
const baseURL = process.env.KILN_URL || 'http://127.0.0.1:8127';
const errors = [], external = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) external.push(r.url()); });
await page.clock.install();
await page.goto(baseURL);
await page.clock.runFor(100);
const snapshot = () => page.evaluate(() => window.__kiln());
const output = resolve(process.env.KILN_SHOTS || '.playtest');
await mkdir(output, { recursive: true });
const shot = name => page.screenshot({ path: resolve(output, name), type: 'jpeg', quality: 91 });
assert.equal((await snapshot()).mode, 'title');
await shot('02-how-to-play.jpg');
await page.keyboard.press('Enter');
await page.clock.runFor(500);
assert.equal((await snapshot()).mode, 'play');
await page.keyboard.press('p'); const frozen = (await snapshot()).time;
await page.clock.runFor(2000); assert.equal((await snapshot()).time, frozen);
await page.keyboard.press('p'); await page.clock.runFor(200);
assert.ok((await snapshot()).time > frozen);
await page.keyboard.press('m'); await page.keyboard.press('m');
let holding = false, savedCover = false, savedAction = false, peak = 0, shifts = 1, coverQuality = -1;
const milestones = [];
for (let tick = 0; tick < 1600; tick++) {
  const s = await snapshot(); peak = Math.max(peak, s.score);
  if (s.mode === 'over') {
    milestones.push({ type: 'over', score: s.score, wave: s.wave, time: s.time });
    await page.clock.runFor(1400); await shot('04-shift-closed.jpg');
    if (s.wave >= 3 && savedCover && savedAction) break;
    await page.keyboard.press('Enter'); await page.clock.runFor(100); holding = false; shifts++;
    continue;
  }
  // A human-like mouse pilot: follow nearby salvage, lead moving cinders, bank full loads.
  let target = null, cost = Infinity;
  for (const p of s.scrap) {
    const a = Math.atan2(p.y - 435, p.x - 435);
    const diff = Math.abs(Math.atan2(Math.sin(a - s.angle), Math.cos(a - s.angle)));
    const danger = s.cinders.some(e => Math.abs(e.radius - s.radius) < 70 && Math.abs(Math.atan2(Math.sin(e.angle - a), Math.cos(e.angle - a))) < .3);
    const c = diff + (danger ? 4 : 0);
    if (c < cost) { target = p; cost = c; }
  }
  const close = s.cinders.some(e => Math.hypot(e.x - s.ship.x, e.y - s.ship.y) < 70);
  if (close && s.dashCooldown <= 0) await page.keyboard.press('Space');
  if (target) await page.mouse.move(target.x, target.y);
  if (s.cargo >= 5 || s.heat > 65) {
    if (holding) { await page.mouse.up(); holding = false; }
    await page.clock.runFor(350);
  } else if (!holding) { await page.mouse.down(); holding = true; }
  await page.clock.runFor(100);
  const after = await snapshot();
  const quality = after.cargo * 10 + after.combo * 2 + after.wave * 3 + after.lives * 2 + Math.min(8, after.cinders.length);
  if (after.mode === 'play' && after.wave >= 2 && after.cargo >= 3 && after.combo >= 3 && after.cinders.length >= 4 && quality > coverQuality) {
    await shot('01-orbit-salvage.jpg'); savedCover = true; coverQuality = quality;
    milestones.push({ type: 'cover', score: after.score, wave: after.wave, cargo: after.cargo, combo: after.combo, time: after.time });
  }
  if (after.wave >= 3 && after.cinders.length >= 6 && !savedAction) {
    await shot('03-hot-shift.jpg'); savedAction = true;
    milestones.push({ type: 'action', score: after.score, wave: after.wave, time: after.time });
  }
  if (tick % 200 === 0) milestones.push({ type: 'progress', score: after.score, wave: after.wave, time: after.time });
  if (after.time >= 110 && savedCover && savedAction) {
    // Stop steering and let the actual game reach its game-over screen.
    if (holding) await page.mouse.up();
    await page.keyboard.down('j');
    for (let i = 0; i < 100 && (await snapshot()).mode !== 'over'; i++) await page.clock.runFor(1000);
    await page.keyboard.up('j');
    assert.equal((await snapshot()).mode, 'over'); await shot('04-shift-closed.jpg'); break;
  }
}
const end = await snapshot();
assert.ok(peak > 0, 'Pilot scored'); assert.ok(savedCover, 'Playable cover captured');
assert.ok(savedAction, 'Later-wave action captured'); assert.equal(errors.length, 0, JSON.stringify(errors));
assert.equal(external.length, 0, 'No external network requests');
await page.keyboard.press('Enter'); await page.clock.runFor(100);
const restart = await snapshot(); assert.equal(restart.score, 0); assert.equal(restart.lives, 3);
assert.equal(restart.mode, 'play'); assert.ok(restart.best >= peak);
const report = { errors, external, peak, shifts, milestones, end: { mode: end.mode, score: end.score, wave: end.wave }, restart: { score: restart.score, lives: restart.lives, best: restart.best } };
await writeFile(resolve(output, 'browser-results.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
