// SPDX-License-Identifier: MIT
import { colors as C, CX, CY } from './math.js';
import { text, mono, line, diamond } from './draw.js';

function modalPlate(ctx, y, height) {
  ctx.fillStyle = '#101c23ed'; ctx.fillRect(100, y, 670, height);
  ctx.strokeStyle = '#6f8586'; ctx.lineWidth = 1; ctx.strokeRect(100, y, 670, height);
  ctx.fillStyle = C.orange; ctx.fillRect(100, y, 5, height);
}
export function drawTitleScreen(ctx, time) {
  modalPlate(ctx, 217, 429);
  mono(ctx, 'A ONE-PILOT SALVAGE OPERATION', CX, 254, 11, C.orange, 'center');
  text(ctx, 'FEED THE', CX, 320, 58, C.paper, 900, 'center');
  text(ctx, 'FURNACE.', CX, 380, 64, C.orange, 900, 'center');
  text(ctx, 'Catch scrap. Bank heat. Don’t burn out.', CX, 420, 19, C.paper, 500, 'center');
  line(ctx, 144, 444, 726, 444);
  const rules = [
    ['01', 'MOVE THE MOUSE', 'Orbit the core. Dodge red cinders.'],
    ['02', 'HOLD LEFT CLICK', 'Pull in scrap. Carry up to five.'],
    ['03', 'RELEASE TO BANK', 'Bigger loads pay more. Heat hurts.'],
  ];
  rules.forEach(([n, title, subtitle], i) => {
    const x = 151 + i * 195;
    mono(ctx, n, x, 474, 12, C.orange);
    text(ctx, title, x, 499, 13, C.paper, 800);
    text(ctx, subtitle.split('. ')[0] + '.', x, 521, 12, C.muted);
    text(ctx, subtitle.split('. ')[1] || '', x, 539, 12, C.muted);
  });
  ctx.fillStyle = C.mint; ctx.fillRect(222, 568, 426, 48);
  text(ctx, 'ENTER THE KILN  ↵', CX, 599, 18, C.ink, 800, 'center');
  mono(ctx, 'ENTER OR CLICK   /   SPACE TO DASH   /   A–D ALSO ORBITS', CX, 631, 10, C.muted, 'center');
}

export function drawGameOverScreen(ctx, w, best) {
  modalPlate(ctx, 224, 422);
  mono(ctx, 'SHIFT CLOSED / ' + w.cause.toUpperCase(), CX, 261, 11, C.red, 'center');
  text(ctx, 'BURNED OUT.', CX, 326, 56, C.paper, 900, 'center');
  mono(ctx, 'FINAL SCORE', CX, 361, 12, C.orange, 'center');
  text(ctx, w.score.toLocaleString('en-US'), CX, 423, 62, C.orange, 900, 'center');
  mono(ctx, w.score >= best && w.score > 0 ? 'PERSONAL BEST / NEW SHIFT RECORD' : 'THE FURNACE IS STILL HUNGRY.', CX, 451, 11, C.mint, 'center');
  line(ctx, 142, 473, 728, 473);
  const stats = [['WAVE', String(w.wave).padStart(2, '0')], ['SALVAGED', String(w.banked)], ['BEST CHAIN', '×' + w.bestCombo]];
  stats.forEach(([k, v], i) => {
    const x = 230 + i * 205;
    mono(ctx, k, x, 500, 10, C.muted, 'center'); text(ctx, v, x, 536, 30, C.paper, 800, 'center');
  });
  ctx.fillStyle = C.mint; ctx.fillRect(222, 566, 426, 48);
  text(ctx, 'ANOTHER SHIFT  ↵', CX, 597, 18, C.ink, 800, 'center');
  mono(ctx, 'ENTER / CLICK TO RESTART   ·   NO WAITING. NO MERCY.', CX, 631, 10, C.muted, 'center');
}
export function drawPauseScreen(ctx) {
  ctx.fillStyle = '#101c23c9'; ctx.fillRect(0, 100, 1200, 650);
  modalPlate(ctx, 310, 220);
  mono(ctx, 'FURNACE ON STANDBY', CX, 352, 12, C.orange, 'center');
  text(ctx, 'TAKE A BREATH.', CX, 412, 44, C.paper, 900, 'center');
  text(ctx, 'P / ESC TO RESUME', CX, 476, 18, C.mint, 800, 'center');
}
export function drawFirstShiftHint(ctx, w) {
  if (w.time > 12 || w.banked > 0) return;
  const hint = w.cargo.length > 0 ? 'RELEASE TO BANK YOUR LOAD →' : 'HOLD CLICK NEAR A DIAMOND TO CATCH';
  mono(ctx, hint, CX, CY + 180, 12, C.paper, 'center');
}
