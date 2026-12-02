// SPDX-License-Identifier: MIT
export const TAU = Math.PI * 2;
export const CX = 435, CY = 435;
export const colors = {
  ink: '#101c23', paper: '#eee6d3', muted: '#7f979b', line: '#2b4148',
  mint: '#77efc8', orange: '#ffad59', red: '#ff6267', gold: '#ffe5a1',
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function seededRandom(seed = 8731) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function polar(angle, radius) {
  return { x: CX + Math.cos(angle) * radius, y: CY + Math.sin(angle) * radius };
}
