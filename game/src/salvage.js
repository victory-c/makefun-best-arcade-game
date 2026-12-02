// SPDX-License-Identifier: MIT
import { TAU, CX, CY, polar, clamp, angleDiff, distance, seededRandom } from './math.js';

// Pure simulation: all timings in seconds, events consumed by the presentation layer.
export class SalvageWorld {
  constructor(seed = 8731) {
    this.random = seededRandom(seed);
    this.time = 0; this.score = 0; this.wave = 1; this.lives = 3;
    this.angle = -Math.PI / 2; this.radius = 232;
    this.ship = polar(this.angle, this.radius);
    this.scrap = []; this.cinders = []; this.cargo = []; this.shots = [];
    this.events = []; this.particles = []; this.labels = [];
    this.heat = 0; this.combo = 1; this.comboTime = 0; this.bestCombo = 1;
    this.dashCooldown = 0; this.dashTime = 0; this.invulnerable = 1.5;
    this.spawnTimer = 0; this.enemyTimer = 3; this.holding = false;
    this.ended = false; this.banked = 0; this.deliveries = 0; this.nearMisses = 0;
    this.cause = ''; this.shake = 0; this.waveBanner = 2.5; this.pendingVent = null;
    for (let i = 0; i < 12; i++) this.spawnScrap(i * TAU / 12);
  }
  event(type, data = {}) { this.events.push({ type, ...data }); }
  spawnScrap(angle = this.random() * TAU) {
    const heavy = this.random() > .76;
    const r = 188 + this.random() * 85;
    this.scrap.push({ angle, radius: r, speed: (.045 + this.random() * .09) * (this.random() > .5 ? 1 : -1), heavy, ...polar(angle, r) });
  }
  planVent() {
    const aimed = this.wave > 1 && this.random() > .5;
    const angle = aimed ? this.angle + (this.random() - .5) * .65 : this.random() * TAU;
    const count = this.wave >= 4 ? 3 : this.wave >= 2 ? 2 : 1;
    this.pendingVent = Array.from({ length: count }, (_, i) => angle + (i - (count - 1) / 2) * .32);
  }
  spawnCinder() {
    if (!this.pendingVent) this.planVent();
    for (const a of this.pendingVent) {
      const speed = 48 + Math.min(12, this.wave) * 7;
      this.cinders.push({ ...polar(a, 61), angle: a, radius: 61, speed, grazed: false });
    }
    this.pendingVent = null;
    this.event('vent');
  }
  burst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = this.random() * TAU, speed = 30 + this.random() * 180;
      this.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: .3 + this.random() * .6, color });
    }
  }
  label(text, x, y, color = '#77efc8') { this.labels.push({ text, x, y, color, life: 1.25 }); }
  releaseCargo() {
    const n = this.cargo.length;
    if (!n) return;
    // A whole load is one scoring transaction; every shard shares the release multiplier.
    const multiplier = n * this.combo;
    this.cargo.forEach((cargo, index) => {
      this.shots.push({ x: this.ship.x, y: this.ship.y, delay: index * .06,
        value: (cargo.heavy ? 180 : 100) * multiplier, heavy: cargo.heavy, last: index === n - 1, load: n });
    });
    this.deliveries++;
    this.cargo = []; this.heat = Math.max(0, this.heat - 24);
    this.event('launch', { n });
  }
  hurt(cause) {
    if (this.invulnerable > 0 || this.ended) return;
    this.lives--; this.cause = cause; this.combo = 1; this.comboTime = 0;
    this.cargo = []; this.heat = 0; this.shake = 14;
    this.invulnerable = 2.2;
    this.burst(this.ship.x, this.ship.y, '#ff6267', 40);
    this.label(cause.toUpperCase(), this.ship.x, this.ship.y - 32, '#ff6267');
    this.event('hit');
    if (this.lives <= 0) { this.ended = true; this.holding = false; this.event('over'); }
  }
  updateScrap(dt) {
    for (const s of this.scrap) {
      s.angle += s.speed * dt;
      const home = polar(s.angle, s.radius);
      const d = distance(s, this.ship);
      if (this.holding && this.cargo.length < 5 && d < 96) {
        const pull = Math.min(1, dt * 8);
        s.x += (this.ship.x - s.x) * pull;
        s.y += (this.ship.y - s.y) * pull;
        if (d < 24) {
          this.cargo.push({ heavy: s.heavy }); s.caught = true;
          this.event('catch', { n: this.cargo.length });
          this.burst(s.x, s.y, s.heavy ? '#ffad59' : '#77efc8', 8);
          if (this.cargo.length === 5) this.label('FULL LOAD / RELEASE!', this.ship.x, this.ship.y - 40, '#ffe5a1');
        }
      } else {
        s.x += (home.x - s.x) * Math.min(1, dt * 2);
        s.y += (home.y - s.y) * Math.min(1, dt * 2);
      }
    }
    this.scrap = this.scrap.filter(s => !s.caught);
  }
  updateCinders(dt) {
    for (const e of this.cinders) {
      e.radius += e.speed * dt;
      Object.assign(e, polar(e.angle, e.radius));
      const d = distance(e, this.ship);
      if (d < 24 && !e.dead) { this.hurt('Cinder collision'); e.dead = true; }
      else if (d < 44 && !e.grazed && this.invulnerable <= 0) {
        e.grazed = true; this.nearMisses++; this.score += 25 * this.combo;
        this.heat = Math.max(0, this.heat - 6);
        this.label('GRAZE +25', this.ship.x, this.ship.y - 30);
        this.event('graze');
      }
    }
    this.cinders = this.cinders.filter(e => !e.dead && e.radius < 345);
  }
  updateShots(dt) {
    for (const s of this.shots) {
      if (s.delay > 0) { s.delay -= dt; continue; }
      const dx = CX - s.x, dy = CY - s.y, d = Math.hypot(dx, dy);
      s.x += dx / d * 530 * dt; s.y += dy / d * 530 * dt;
      for (const e of this.cinders) {
        if (!e.dead && distance(s, e) < 23) {
          e.dead = true; this.score += 75; this.burst(e.x, e.y, '#ff6267', 20);
          this.label('CLEAR +75', e.x, e.y, '#ffad59'); this.event('clear');
        }
      }
      if (d < 52) {
        s.dead = true; this.score += s.value; this.banked++;
        this.burst(s.x, s.y, s.heavy ? '#ffad59' : '#77efc8', 20);
        this.shake = Math.max(this.shake, 3);
        this.label('+' + s.value.toLocaleString('en-US'), CX + (this.random() - .5) * 75, CY - 50);
        this.event('bank', { value: s.value });
        if (s.last) {
          this.combo = Math.min(8, this.combo + 1); this.comboTime = 6;
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          if (s.load === 5) { this.heat = 0; this.event('jackpot'); this.label('PERFECT SMELT', CX, CY + 86, '#ffe5a1'); }
        }
      }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  stepEffects(dt) {
    this.waveBanner = Math.max(0, this.waveBanner - dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .98; p.vy *= .98; p.life -= dt; }
    for (const l of this.labels) { l.y -= dt * 28; l.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    this.labels = this.labels.filter(l => l.life > 0);
  }
  step(dt, input = {}) {
    if (this.ended) { this.stepEffects(dt); return; }
    dt = Math.min(dt, 1 / 30); this.time += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashTime = Math.max(0, this.dashTime - dt);
    this.comboTime = Math.max(0, this.comboTime - dt);
    if (!this.comboTime) this.combo = 1;
    if (input.dash && this.dashCooldown <= 0) {
      this.dashTime = .3; this.dashCooldown = 3;
      this.invulnerable = Math.max(this.invulnerable, .38);
      this.heat = Math.max(0, this.heat - 18); this.event('dash');
    }
    const turnSpeed = (this.dashTime ? 7.5 : 3.2) / (1 + this.cargo.length * .065);
    const turn = input.turn || 0;
    if (turn) this.angle += turn * turnSpeed * dt;
    else if (Number.isFinite(input.targetAngle)) this.angle += clamp(angleDiff(input.targetAngle, this.angle), -turnSpeed * dt, turnSpeed * dt);
    this.radius = clamp(this.radius + (input.radial || 0) * 120 * dt, 155, 285);
    this.ship = polar(this.angle, this.radius);
    if (this.holding && !input.hold) this.releaseCargo();
    this.holding = !!input.hold;
    this.heat = clamp(this.heat + (this.cargo.length ? this.cargo.length * 3.4 + this.cargo.filter(s => s.heavy).length * 2 : -22) * dt, 0, 100);
    if (this.heat >= 100) this.hurt('Cargo overheated');
    this.updateScrap(dt);
    this.updateCinders(dt);
    this.updateShots(dt);
    const nextWave = 1 + Math.floor(this.time / 22);
    if (nextWave !== this.wave) {
      this.wave = nextWave; this.waveBanner = 3; this.event('wave');
      this.label('WAVE ' + String(this.wave).padStart(2, '0'), CX, CY - 95, '#ffad59');
    }
    this.spawnTimer -= dt; this.enemyTimer -= dt;
    if (this.spawnTimer <= 0) { if (this.scrap.length < 18) this.spawnScrap(); this.spawnTimer = .65; }
    if (this.enemyTimer <= .65 && !this.pendingVent) this.planVent();
    if (this.enemyTimer <= 0) { this.spawnCinder(); this.enemyTimer = Math.max(.75, 2.1 - this.wave * .18); }
    this.stepEffects(dt);
  }
}
