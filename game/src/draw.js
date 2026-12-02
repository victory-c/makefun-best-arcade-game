// SPDX-License-Identifier: MIT
import { colors as C, TAU } from './math.js';
export function text(ctx, label, x, y, size = 14, color = C.paper, weight = 500, align = 'left') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${weight >= 800 ? 'Arial Black, Arial' : 'Arial, sans-serif'}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(label, x, y);
}
export function mono(ctx, label, x, y, size = 12, color = C.muted, align = 'left') {
  ctx.font = `500 ${size}px ui-monospace, monospace`; ctx.textAlign = align;
  ctx.fillStyle = color; ctx.fillText(label, x, y);
}
export function line(ctx, x1, y1, x2, y2, color = C.line, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function circle(ctx, x, y, r, color, width = 1, fill = false) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = width;
  if (fill) { ctx.fillStyle = color; ctx.fill(); } else { ctx.strokeStyle = color; ctx.stroke(); }
}
export function diamond(ctx, x, y, r, color, rotation = 0, fill = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath();
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2; fill ? ctx.fill() : ctx.stroke(); ctx.restore();
}
export function glow(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color); g.addColorStop(1, 'transparent');
  ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
export function panel(ctx, x, y, width, height, title, number) {
  ctx.fillStyle = '#14262d'; ctx.fillRect(x, y, width, height);
  line(ctx, x, y, x + width, y, C.line);
  mono(ctx, number, x + 18, y + 26, 11, C.orange);
  mono(ctx, title, x + 48, y + 26, 11, C.muted);
}
