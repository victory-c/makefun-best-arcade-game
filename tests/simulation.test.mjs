// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { SalvageWorld } from '../game/src/salvage.js';
import { CX, CY, polar, angleDiff } from '../game/src/math.js';
const advance = (w, seconds, input = {}) => {
  for (let i = 0; i < seconds * 120; i++) w.step(1 / 120, input);
};
const quiet = () => {
  const w = new SalvageWorld(); w.enemyTimer = 999; w.spawnTimer = 999;
  w.scrap = []; return w;
};
test('seeded runs reproduce every simulation field', () => {
  const a = new SalvageWorld(501), b = new SalvageWorld(501);
  for (let i = 0; i < 10000; i++) {
    const input = { turn: Math.sin(i / 400) > 0 ? 1 : -1, hold: i % 300 < 250, dash: i % 450 === 0 };
    a.step(1 / 120, input); b.step(1 / 120, input);
  }
  assert.deepEqual({ ...a, random: null }, { ...b, random: null });
});
test('mouse steering follows shortest arc and speed limits', () => {
  const w = quiet(); w.angle = Math.PI - .01;
  w.step(1 / 120, { targetAngle: -Math.PI + .01 });
  assert.ok(Math.abs(angleDiff(w.angle, -Math.PI + .01)) < .001);
  const before = w.angle; w.step(1 / 120, { targetAngle: 0 });
  assert.ok(Math.abs(w.angle - before) <= 3.2 / 120 + 1e-6);
});
test('magnet catches nearby scrap and caps at five', () => {
  const w = quiet();
  for (let i = 0; i < 8; i++) w.scrap.push({ ...w.ship, angle: w.angle, radius: w.radius, speed: 0, heavy: false });
  advance(w, .2, { hold: true });
  assert.equal(w.cargo.length, 5); assert.equal(w.scrap.length, 3);
});
test('five normal shards bank 2500 and start chain, cooling fully', () => {
  const w = quiet(); w.cargo = Array.from({ length: 5 }, () => ({ heavy: false }));
  w.heat = 85; w.holding = true;
  advance(w, 1);
  assert.equal(w.score, 2500); assert.equal(w.banked, 5);
  assert.equal(w.combo, 2); assert.equal(w.heat, 0);
  assert.equal(w.cargo.length, 0); assert.equal(w.shots.length, 0);
});
test('amber values and release-time multiplier are stable', () => {
  const w = quiet(); w.combo = 3; w.comboTime = 6;
  w.cargo = [{ heavy: true }, { heavy: false }]; w.holding = true;
  advance(w, 1);
  assert.equal(w.score, (180 + 100) * 2 * 3);
  assert.equal(w.combo, 4);
});
test('six-second combo expires', () => {
  const w = quiet(); w.combo = 8; w.comboTime = 1;
  advance(w, 1.1); assert.equal(w.combo, 1);
});
test('overheat costs one hull, clears cargo, explains death', () => {
  const w = quiet(); w.invulnerable = 0; w.heat = 99.99;
  w.cargo = [{ heavy: true }]; advance(w, .1, { hold: true });
  assert.equal(w.lives, 2); assert.equal(w.cause, 'Cargo overheated');
  assert.equal(w.cargo.length, 0); assert.equal(w.heat, 0);
});
test('collision, grace period, then game over on third hit', () => {
  const w = quiet(); w.invulnerable = 0;
  const hit = () => {
    w.cinders.push({ ...w.ship, angle: w.angle, radius: w.radius, speed: 0 });
    w.step(1 / 120);
  };
  hit(); assert.equal(w.lives, 2); hit(); assert.equal(w.lives, 2);
  advance(w, 2.3); hit(); assert.equal(w.lives, 1);
  advance(w, 2.3); hit(); assert.equal(w.lives, 0); assert.ok(w.ended);
  const score = w.score; advance(w, 5); assert.equal(w.score, score);
});
test('dash shields and cools with a three-second cooldown', () => {
  const w = quiet(); w.invulnerable = 0; w.heat = 50;
  w.step(1 / 120, { dash: true }); assert.equal(w.dashCooldown, 3);
  assert.ok(w.invulnerable > 0); assert.ok(w.heat < 33);
  w.step(1 / 120, { dash: true }); assert.ok(w.dashCooldown < 3);
});
test('grazes award risk points once, never damage', () => {
  const w = quiet(); w.invulnerable = 0; w.combo = 3; w.comboTime = 6;
  w.cinders.push({ ...polar(w.angle + .14, w.radius), angle: w.angle + .14, radius: w.radius, speed: 0, grazed: false });
  advance(w, .1); assert.equal(w.score, 75); assert.equal(w.nearMisses, 1); assert.equal(w.lives, 3);
});
test('delivery clears a cinder along its path and still banks', () => {
  const w = quiet(); w.holding = true; w.cargo = [{ heavy: false }];
  w.cinders.push({ ...polar(w.angle, 120), angle: w.angle, radius: 120, speed: 0, grazed: false });
  advance(w, 1); assert.equal(w.score, 175); assert.equal(w.banked, 1);
});
test('wave patterns escalate every 22 seconds', () => {
  const w = quiet(); advance(w, 66.1); assert.equal(w.wave, 4);
  w.spawnCinder(); assert.equal(w.cinders.length, 3);
});
test('vent telegraph locks its direction before firing', () => {
  const w = quiet(); w.enemyTimer = .64;
  w.step(1 / 120); assert.equal(w.pendingVent.length, 1);
  const planned = w.pendingVent[0];
  advance(w, .7, { turn: 1 });
  assert.equal(w.pendingVent, null); assert.equal(w.cinders.length, 1);
  assert.equal(w.cinders[0].angle, planned);
});
test('late-wave cinders remain bounded and dodgeable', () => {
  const w = quiet(); w.wave = 999; w.spawnCinder();
  assert.equal(w.cinders.length, 3);
  assert.ok(w.cinders.every(e => e.speed <= 132));
});
test('no non-finite numbers or unbounded entities in long random play', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const w = new SalvageWorld(seed);
    for (let tick = 0; tick < 18000 && !w.ended; tick++) {
      w.step(1 / 120, { targetAngle: tick / 300, hold: tick % 200 < 170, radial: Math.sin(tick / 300), dash: tick % 370 === 0 });
      for (const key of ['score', 'angle', 'radius', 'heat', 'combo']) assert.ok(Number.isFinite(w[key]), key);
      assert.ok(w.lives >= 0 && w.lives <= 3); assert.ok(w.heat >= 0 && w.heat <= 100);
      assert.ok(w.scrap.length <= 18 && w.cargo.length <= 5 && w.particles.length < 1000);
      w.events.length = 0;
    }
  }
});

test('orbit stays inside the playable annulus', () => {
  const w = quiet(); advance(w, 4, { radial: -1 }); assert.equal(w.radius, 155);
  advance(w, 4, { radial: 1 }); assert.equal(w.radius, 285);
  assert.ok(Number.isFinite(w.ship.x) && Number.isFinite(w.ship.y));
});
