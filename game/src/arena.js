// SPDX-License-Identifier: MIT
import { CX, CY, TAU, colors as C, polar } from './math.js';
import { text, mono, line, circle, diamond, glow } from './draw.js';

export function drawFurnaceArena(ctx, w, reducedMotion = false) {
  ctx.save();
  if (w.shake && !reducedMotion) ctx.translate(Math.sin(w.time * 111) * w.shake * .5, Math.cos(w.time * 97) * w.shake * .5);
  // Concentric instrument plate: the furnace is the arena's single visual anchor.
  glow(ctx, CX, CY, 300, '#ffad5909');
  circle(ctx, CX, CY, 316, '#3c565e', 2); circle(ctx, CX, CY, 305, '#78938e', 2);
  circle(ctx, CX, CY, 294, '#324a52');
  // Split retaining clamps give this machine its own silhouette, even at thumbnail scale.
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + Math.PI / 4;
    ctx.strokeStyle = '#314b52'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(CX, CY, 320, a - .19, a + .19); ctx.stroke();
    ctx.strokeStyle = '#b89765'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(CX, CY, 322, a - .13, a + .13); ctx.stroke();
    const bolt = polar(a, 322); diamond(ctx, bolt.x, bolt.y, 5, C.orange, a);
  }
  for (let i = 0; i < 120; i++) {
    const a = i * TAU / 120;
    const p = polar(a, i % 5 === 0 ? 296 : 301), q = polar(a, 307);
    line(ctx, p.x, p.y, q.x, q.y, i % 5 === 0 ? '#889b98' : C.line, 1);
  }
  ctx.setLineDash([3, 9]);
  for (const r of [155, 232, 280]) circle(ctx, CX, CY, r, '#30454b');
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, p = polar(a, 105), q = polar(a, 288);
    line(ctx, p.x, p.y, q.x, q.y, '#20343b');
  }
  mono(ctx, 'N / 00', CX, CY - 330, 10, C.muted, 'center');
  mono(ctx, '270', CX - 332, CY + 4, 10, C.muted, 'center');
  mono(ctx, '090', CX + 333, CY + 4, 10, C.muted, 'center');
  for (const s of w.scrap) {
    glow(ctx, s.x, s.y, 20, s.heavy ? '#ffad5922' : '#77efc817');
    diamond(ctx, s.x, s.y, s.heavy ? 10 : 7, s.heavy ? C.orange : C.mint, s.angle * .5);
    if (s.heavy) diamond(ctx, s.x, s.y, 4, C.ink, s.angle * .5);
  }
  // Telegraph the exact next exhaust lanes before firing; aim is locked at warning time.
  if (w.pendingVent) {
    for (const a of w.pendingVent) {
      const p = polar(a, 91), q = polar(a, 293);
      ctx.setLineDash([5, 9]); line(ctx, p.x, p.y, q.x, q.y, '#ff62673a'); ctx.setLineDash([]);
      const v = polar(a, 95);
      diamond(ctx, v.x, v.y, 7 + (1 - w.enemyTimer / .65) * 4, C.red, a, false);
    }
  }
  // Hot exhaust keeps its direction visible with a tail and a bright leading edge.
  for (const e of w.cinders) {
    if (e.dead) continue;
    const back = polar(e.angle, e.radius - 22);
    line(ctx, back.x, back.y, e.x, e.y, '#ff626755', 7);
    glow(ctx, e.x, e.y, 27, '#ff626733');
    diamond(ctx, e.x, e.y, 10, C.red, e.angle + Math.PI / 4);
    circle(ctx, e.x, e.y, 3, C.paper, 1, true);
  }
  // Vent ports light before the next burst; the fill is a readable countdown.
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12 + w.time * .045;
    const p = polar(a, 76), q = polar(a, 87);
    line(ctx, p.x, p.y, q.x, q.y, w.enemyTimer < .55 ? C.red : '#ffad5966', 5);
  }
  glow(ctx, CX, CY, 130, '#ff8d3b22');
  circle(ctx, CX, CY, 66, '#ffad5944', 2);
  circle(ctx, CX, CY, 56, C.orange, 2);
  ctx.save(); ctx.translate(CX, CY); ctx.rotate(w.time * .18);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(TAU / 6); ctx.fillStyle = '#ffad59'; ctx.globalAlpha = .14;
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(49, -17); ctx.lineTo(42, 21); ctx.fill();
  }
  ctx.restore();
  diamond(ctx, CX, CY, 31, C.orange, Math.PI / 4, false);
  text(ctx, 'K', CX, CY + 11, 32, C.gold, 900, 'center');
  mono(ctx, 'THE CORE', CX, CY + 112, 10, '#a98b67', 'center');
  for (const s of w.shots) {
    if (s.delay > 0) continue;
    const a = Math.atan2(CY - s.y, CX - s.x);
    line(ctx, s.x - Math.cos(a) * 25, s.y - Math.sin(a) * 25, s.x, s.y, C.mint, 3);
    diamond(ctx, s.x, s.y, 8, C.gold, a);
  }
  drawMagneticShip(ctx, w);
  for (const p of w.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3);
  }
  ctx.globalAlpha = 1;
  for (const l of w.labels) {
    ctx.globalAlpha = Math.min(1, l.life * 2);
    mono(ctx, l.text, l.x, l.y, 13, l.color, 'center');
  }
  ctx.globalAlpha = 1; ctx.restore();
}

export function drawMagneticShip(ctx, w) {
  const { x, y } = w.ship;
  if (w.holding) {
    const g = ctx.createRadialGradient(x, y, 10, x, y, 96);
    g.addColorStop(0, '#77efc800'); g.addColorStop(.8, '#77efc809'); g.addColorStop(1, '#77efc828');
    circle(ctx, x, y, 96, g, 1, true);
    ctx.setLineDash([5, 7]); circle(ctx, x, y, 95, '#77efc855'); ctx.setLineDash([]);
  }
  for (let i = 0; i < w.cargo.length; i++) {
    const a = w.time * 2.6 + i * TAU / w.cargo.length;
    const sx = x + Math.cos(a) * 34, sy = y + Math.sin(a) * 34;
    line(ctx, x, y, sx, sy, '#77efc877');
    diamond(ctx, sx, sy, 7, w.cargo[i].heavy ? C.orange : C.mint, a);
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(w.angle + Math.PI / 2);
  glow(ctx, 0, 0, 35, w.dashTime ? '#eee6d377' : '#77efc82a');
  if (w.invulnerable > 0) circle(ctx, 0, 0, 23, '#eee6d388', 1.5);
  if (w.dashTime) { line(ctx, 0, 14, 0, 48, C.mint, 6); line(ctx, -5, 16, -5, 36, C.paper, 2); }
  ctx.fillStyle = w.heat > 75 ? C.orange : C.paper;
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(13, 12); ctx.lineTo(0, 6); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
  diamond(ctx, 0, 0, 4, C.ink); ctx.restore();
}
