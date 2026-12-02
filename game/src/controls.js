// SPDX-License-Identifier: MIT
import { CX, CY } from './math.js';

export class OrbitControls {
  constructor(canvas, action) {
    this.keys = new Set(); this.pointer = null; this.down = false; this.dash = false;
    const locate = e => {
      const r = canvas.getBoundingClientRect();
      this.pointer = { x: (e.clientX - r.left) * 1200 / r.width, y: (e.clientY - r.top) * 800 / r.height };
    };
    canvas.addEventListener('pointermove', locate);
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      locate(e); canvas.focus(); canvas.setPointerCapture(e.pointerId);
      if (action('start')) { this.down = false; return; }
      this.down = true;
    });
    canvas.addEventListener('pointerup', () => { this.down = false; });
    canvas.addEventListener('pointercancel', () => { this.down = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Enter') action('start');
      if (e.code === 'KeyP' || e.code === 'Escape') action('pause');
      if (e.code === 'KeyM') action('mute');
      if (e.code === 'Space') this.dash = true;
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.reset(); action('blur'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.reset(); action('blur'); } });
  }
  reset() { this.keys.clear(); this.down = false; this.dash = false; }
  sample() {
    const k = this.keys;
    const state = {
      targetAngle: this.pointer ? Math.atan2(this.pointer.y - CY, this.pointer.x - CX) : undefined,
      turn: Number(k.has('KeyD') || k.has('ArrowRight')) - Number(k.has('KeyA') || k.has('ArrowLeft')),
      radial: Number(k.has('KeyS') || k.has('ArrowDown')) - Number(k.has('KeyW') || k.has('ArrowUp')),
      hold: this.down || k.has('KeyJ'), dash: this.dash,
    };
    this.dash = false; return state;
  }
}
