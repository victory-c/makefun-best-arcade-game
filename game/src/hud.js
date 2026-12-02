// SPDX-License-Identifier: MIT
import { colors as C } from './math.js';
import { text, mono, line, diamond, panel } from './draw.js';

export function drawCabinet(ctx, w, best, muted, paused) {
  ctx.fillStyle = C.ink; ctx.fillRect(0, 0, 1200, 800);
  // Quiet drafting grid; never competes with the threat colours.
  for (let x = 25; x < 1200; x += 30) for (let y = 115; y < 760; y += 30) {
    ctx.fillStyle = '#25383e'; ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = C.orange; ctx.fillRect(0, 0, 1200, 5);
  text(ctx, 'KILN', 38, 69, 57, C.paper, 900);
  mono(ctx, '/ ORBIT SALVAGE', 213, 43, 12, C.orange);
  mono(ctx, 'CATCH. BANK. DON’T BURN.', 214, 65, 10, C.muted);
  line(ctx, 38, 94, 1162, 94, '#40545a');
  mono(ctx, 'SCORE', 520, 32, 10, C.muted);
  text(ctx, String(w.score).padStart(7, '0'), 517, 73, 40, C.paper, 800);
  mono(ctx, 'BEST  ' + String(Math.max(best, w.score)).padStart(7, '0'), 722, 35, 10, C.muted);
  mono(ctx, 'WAVE', 879, 32, 10, C.muted);
  text(ctx, String(w.wave).padStart(2, '0'), 877, 73, 40, C.orange, 800);
  mono(ctx, 'HULL', 1012, 32, 10, C.muted);
  for (let i = 0; i < 3; i++) diamond(ctx, 1024 + i * 43, 58, 12, i < w.lives ? C.mint : C.line, 0, i < w.lives);
  line(ctx, 838, 118, 838, 736);
  drawRiskDashboard(ctx, w);
  line(ctx, 38, 755, 1162, 755, '#40545a');
  mono(ctx, 'MOUSE  ORBIT     HOLD  CATCH     RELEASE  BANK', 38, 782, 12, C.paper);
  mono(ctx, 'SPACE  DASH', 634, 782, 12, C.mint);
  mono(ctx, `${paused ? 'RESUME' : 'PAUSE'} [P]   ${muted ? 'SOUND OFF' : 'SOUND ON'} [M]`, 1162, 782, 10, C.muted, 'right');
}

export function drawRiskDashboard(ctx, w) {
  const x = 866, width = 296;
  panel(ctx, x, 122, width, 168, 'MAGNETIC LOAD', '01');
  text(ctx, String(w.cargo.length).padStart(2, '0'), x + 18, 218, 63, C.paper, 800);
  text(ctx, '/ 05', x + 107, 217, 25, C.muted, 500);
  const full = w.cargo.length === 5;
  mono(ctx, w.ended ? 'SHIFT CLOSED / PRESS ENTER' : full ? 'FULL LOAD — RELEASE NOW' : w.holding ? 'MAGNET ACTIVE / COLLECTING' : 'HOLD TO ATTRACT SCRAP', x + 18, 248, 11, full ? C.gold : C.mint);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < w.cargo.length ? (w.cargo[i].heavy ? C.orange : C.mint) : '#2b4148';
    ctx.fillRect(x + 18 + i * 53, 264, 46, 6);
  }
  panel(ctx, x, 306, width, 135, 'CARGO TEMPERATURE', '02');
  text(ctx, Math.floor(w.heat) + '°', x + 18, 375, 38, w.heat > 75 ? C.red : C.orange, 800);
  mono(ctx, w.heat > 75 ? 'DANGER / BANK TO COOL' : '100° = HULL DAMAGE', x + 18, 402, 11, w.heat > 75 ? C.red : C.muted);
  ctx.fillStyle = C.line; ctx.fillRect(x + 18, 417, 260, 7);
  ctx.fillStyle = w.heat > 75 ? C.red : C.orange; ctx.fillRect(x + 18, 417, 260 * w.heat / 100, 7);
  panel(ctx, x, 457, width, 134, 'CHAIN MULTIPLIER', '03');
  text(ctx, '×' + w.combo, x + 18, 530, 51, C.mint, 800);
  mono(ctx, w.combo > 1 ? 'BANK AGAIN BEFORE IT FADES' : 'BIGGER LOAD = BIGGER PAYOUT', x + 18, 557, 10, C.muted);
  ctx.fillStyle = C.line; ctx.fillRect(x + 18, 571, 260, 4);
  ctx.fillStyle = C.mint; ctx.fillRect(x + 18, 571, 260 * w.comboTime / 6, 4);
  panel(ctx, x, 607, width, 128, 'EMERGENCY BOOST', '04');
  const ready = w.dashCooldown <= 0;
  text(ctx, ready ? 'DASH READY' : 'RECHARGING', x + 18, 672, 26, ready ? C.paper : C.muted, 800);
  mono(ctx, 'SPACE  /  SHIELD + COOLANT', x + 18, 700, 11, C.muted);
  ctx.fillStyle = C.line; ctx.fillRect(x + 18, 717, 260, 3);
  ctx.fillStyle = C.paper; ctx.fillRect(x + 18, 717, 260 * (1 - w.dashCooldown / 3), 3);
}

export function drawWaveBrief(ctx, w) {
  mono(ctx, 'SECTOR ' + String(w.wave).padStart(2, '0'), 42, 132, 11, C.orange);
  mono(ctx, ['COLD START', 'PAIRED EXHAUST', 'SEEKING CINDERS', 'TRIPLE VENT'][Math.min(3, w.wave - 1)], 42, 152, 10, C.muted);
  mono(ctx, 'SHIFT ' + Math.floor(w.time / 60).toString().padStart(2, '0') + ':' + Math.floor(w.time % 60).toString().padStart(2, '0'), 42, 726, 10, C.muted);
  mono(ctx, 'SALVAGED ' + String(w.banked).padStart(3, '0'), 795, 726, 10, C.muted, 'right');
}
