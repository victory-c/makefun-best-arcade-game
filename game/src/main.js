// SPDX-License-Identifier: MIT
import { SalvageWorld } from './salvage.js';
import { OrbitControls } from './controls.js';
import { FurnaceAudio } from './audio.js';
import { drawFurnaceArena } from './arena.js';
import { drawCabinet, drawWaveBrief } from './hud.js';
import { drawTitleScreen, drawGameOverScreen, drawPauseScreen, drawFirstShiftHint } from './screens.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const sound = new FurnaceAudio();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let best = 0;
try { best = Math.max(0, Number(localStorage.getItem('kiln-best-v1')) || 0); } catch { /* Storage may be blocked. */ }
let world = new SalvageWorld(), mode = 'title', paused = false;
let last = performance.now(), accumulator = 0, frames = 0;
const controls = new OrbitControls(canvas, action => {
  if (action === 'start') {
    sound.unlock();
    if (mode === 'title' || mode === 'over') {
      world = new SalvageWorld(); mode = 'play'; paused = false;
      sound.nextBeat = 0; sound.beat = 0; accumulator = 0; controls.reset();
      status.textContent = 'Shift started. Catch scrap, release to bank. Three hull points.';
      return true;
    }
  }
  if (action === 'pause' && mode === 'play') { paused = !paused; controls.reset(); }
  if (action === 'blur' && mode === 'play') paused = true;
  if (action === 'mute') { sound.unlock(); sound.toggle(); }
  return false;
});
function updateFixedStep() {
  world.step(1 / 120, controls.sample());
  for (const e of world.events) {
    sound.event(e);
    if (e.type === 'hit') status.textContent = `${world.cause}. ${world.lives} hull remaining.`;
    if (e.type === 'wave') status.textContent = `Wave ${world.wave}.`;
  }
  world.events.length = 0;
  if (world.ended) {
    mode = 'over'; best = Math.max(best, world.score);
    try { localStorage.setItem('kiln-best-v1', String(best)); } catch { /* Optional persistence. */ }
    status.textContent = `Game over. Final score ${world.score}. ${world.cause}. Enter to restart.`;
    controls.reset();
  }
}
function renderFrame(now) {
  const elapsed = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  if (mode === 'play' && !paused) {
    accumulator += elapsed;
    while (accumulator >= 1 / 120 && mode === 'play') { updateFixedStep(); accumulator -= 1 / 120; }
    sound.update(world.time, world.wave, true);
  } else {
    accumulator = 0;
    if (mode === 'over') world.stepEffects(elapsed);
  }
  drawCabinet(ctx, world, best, sound.muted, paused);
  drawFurnaceArena(ctx, world, reducedMotion);
  drawWaveBrief(ctx, world);
  if (mode === 'title') drawTitleScreen(ctx, now / 1000);
  else if (mode === 'over') drawGameOverScreen(ctx, world, best);
  else if (paused) drawPauseScreen(ctx);
  else drawFirstShiftHint(ctx, world);
  frames++;
  requestAnimationFrame(renderFrame);
}
// Read-only telemetry for reproducible browser playtests; no alternate game modes or score setters.
Object.defineProperty(window, '__kiln', { value: () => ({
  mode, paused, score: world.score, lives: world.lives, wave: world.wave,
  time: world.time, angle: world.angle, radius: world.radius, heat: world.heat,
  cargo: world.cargo.length, combo: world.combo, banked: world.banked,
  cinders: world.cinders.map(e => ({ x: e.x, y: e.y, angle: e.angle, radius: e.radius })),
  scrap: world.scrap.map(s => ({ x: s.x, y: s.y, heavy: s.heavy })),
  ship: { ...world.ship }, dashCooldown: world.dashCooldown, best, frames,
  pendingVent: world.pendingVent ? [...world.pendingVent] : null, cause: world.cause,
}), writable: false });
requestAnimationFrame(renderFrame);
