// SPDX-License-Identifier: MIT
// Original synthesized score and effects. No samples, assets, or network access.
export class FurnaceAudio {
  constructor() { this.context = null; this.muted = false; this.beat = 0; this.nextBeat = 0; }
  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain(); this.master.gain.value = .19;
        const compressor = this.context.createDynamicsCompressor();
        this.master.connect(compressor); compressor.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    } catch { /* Sound is optional; the simulation remains playable. */ }
  }
  toggle() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : .19, this.context.currentTime, .03);
  }
  tone(hz, length = .12, type = 'sine', volume = .3, end = hz, delay = 0) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime + delay;
    const osc = this.context.createOscillator(), gain = this.context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(Math.max(10, hz), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(10, end), t + length);
    gain.gain.setValueAtTime(.001, t); gain.gain.exponentialRampToValueAtTime(volume, t + .008);
    gain.gain.exponentialRampToValueAtTime(.001, t + length);
    osc.connect(gain); gain.connect(this.master); osc.start(t); osc.stop(t + length + .02);
  }
  event(e) {
    if (e.type === 'catch') this.tone(330 + e.n * 85, .12, 'triangle', .3, 660 + e.n * 40);
    if (e.type === 'launch') this.tone(600, .19, 'sawtooth', .1, 90);
    if (e.type === 'bank') { this.tone(440, .2, 'sine', .4, 880); this.tone(1320, .1, 'triangle', .1, 1320, .06); }
    if (e.type === 'hit') this.tone(130, .4, 'sawtooth', .5, 24);
    if (e.type === 'dash') this.tone(80, .22, 'triangle', .5, 600);
    if (e.type === 'graze') this.tone(1500, .09, 'sine', .15, 2100);
    if (e.type === 'clear') this.tone(220, .13, 'square', .15, 55);
    if (e.type === 'wave' || e.type === 'jackpot') [0, 4, 7, 12].forEach((n, i) => this.tone(330 * 2 ** (n / 12), .25, 'triangle', .22, 330 * 2 ** (n / 12), i * .09));
  }
  update(time, wave, active) {
    if (!active || time < this.nextBeat) return;
    this.nextBeat = time + .28; this.beat++;
    const notes = [55, 55, 82.407, 65.406, 55, 73.416, 82.407, 110];
    if (this.beat % 2 === 0) this.tone(notes[(this.beat / 2) % 8], .2, 'sine', .18);
    if (this.beat % 4 === 0) this.tone(110, .12, 'sine', .3, 35);
    if (wave > 1 && this.beat % 3 === 0) this.tone(880, .025, 'triangle', .035, 440);
  }
}
