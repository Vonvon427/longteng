// Full-bleed pixel-art world renderer with virtual pixel grid & smooth ascent

import { drawDragon } from './dragons.js';
import { drawBiomeScenery, getBiomeForAltitude, getSkyPalette } from './biomes.js';

export class WorldRenderer {
  constructor(canvas, { onBiomeChange, onAltitudeDisplay } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buffer = document.createElement('canvas');
    this.bctx = this.buffer.getContext('2d');

    this.onBiomeChange = onBiomeChange || (() => {});
    this.onAltitudeDisplay = onAltitudeDisplay || (() => {});

    this.currentAltitude = 0;
    this.targetAltitude = 0;
    this.activeTierId = 'jiaolong';
    this.dragonYRatio = 0.22;
    this.lastBiomeId = getBiomeForAltitude(0).id;
    this.announceEnabled = false;

    this.particles = [];
    this.burstParticles = [];
    this.vw = 240;
    this.vh = 360;
    this.time = 0;
    this.lastFrame = performance.now();
    this.rafId = null;

    this._initParticles();
    this.resize();
  }

  setDragonYRatio(ratio) {
    this.dragonYRatio = Math.max(0.14, Math.min(0.42, ratio));
  }

  resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;

    // Choose virtual pixel width so pixels look crisp on tablet portrait & landscape
    const targetVirtualWidth = w >= 900 ? 320 : w >= 600 ? 256 : 200;
    const scale = w / targetVirtualWidth;
    this.vw = Math.max(160, Math.round(w / scale));
    this.vh = Math.max(160, Math.round(h / scale));

    this.buffer.width = this.vw;
    this.buffer.height = this.vh;
    this.bctx.imageSmoothingEnabled = false;
  }

  _initParticles() {
    this.particles = [];
    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        speedX: (Math.random() - 0.5) * 0.04,
        speedY: 0.03 + Math.random() * 0.07,
        size: i % 5 === 0 ? 2 : 1,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  setTargetAltitude(alt, announce = true) {
    this.targetAltitude = Math.max(0, alt);
    this.announceEnabled = announce;
  }

  snapAltitude(alt) {
    this.currentAltitude = Math.max(0, alt);
    this.targetAltitude = this.currentAltitude;
    this.lastBiomeId = getBiomeForAltitude(this.currentAltitude).id;
    this.announceEnabled = false;
    this.onAltitudeDisplay(Math.round(this.currentAltitude), getBiomeForAltitude(this.currentAltitude));
  }

  summonDragon(tierId, altitudeGain) {
    this.activeTierId = tierId;
    if (altitudeGain > 0) {
      this.spawnBurst(tierId);
    }
  }

  spawnBurst(tierId) {
    const colorsByTier = {
      jiaolong: ['#7be8cf', '#2da392', '#ffffff'],
      fucanglong: ['#75e898', '#f0c45d', '#ffffff'],
      qinglong: ['#7ce0ff', '#2694e8', '#ffffff'],
      yinglong: ['#ff8a54', '#ffe594', '#d43728'],
      huanglong: ['#ffe680', '#f4c542', '#ff7338', '#ffffff']
    };
    const palette = colorsByTier[tierId] || ['#ffffff'];
    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.25;
      const spd = 18 + Math.random() * 44;
      this.burstParticles.push({
        x: this.vw * 0.5,
        y: this.vh * this.dragonYRatio,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 10,
        life: 1.0,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 2 : 1
      });
    }
  }

  start() {
    if (this.rafId) return;
    this.lastFrame = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(dt) {
    this.time += dt;

    const diff = this.targetAltitude - this.currentAltitude;
    let climbSpeed = 0;
    if (Math.abs(diff) > 0.5) {
      const step = diff * Math.min(1, dt * 3.4);
      this.currentAltitude += step;
      climbSpeed = Math.max(0, step / Math.max(0.001, dt));
    } else {
      this.currentAltitude = this.targetAltitude;
    }

    const biome = getBiomeForAltitude(this.currentAltitude);
    this.onAltitudeDisplay(Math.round(this.currentAltitude), biome);

    if (this.announceEnabled && biome.id !== this.lastBiomeId && this.currentAltitude > 10) {
      this.lastBiomeId = biome.id;
      this.onBiomeChange(biome);
    } else if (!this.announceEnabled) {
      this.lastBiomeId = biome.id;
    }

    // Update ambient particles
    const speedBoost = 1 + climbSpeed * 0.008;
    for (const p of this.particles) {
      p.x += p.speedX * dt + Math.sin(this.time * 1.4 + p.phase) * 0.006 * dt;
      p.y += p.speedY * dt * speedBoost;
      if (p.y > 1.05) {
        p.y = -0.05;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }

    // Update ascent burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.vy += 28 * dt;
      bp.life -= dt * 1.15;
      if (bp.life <= 0) {
        this.burstParticles.splice(i, 1);
      }
    }
  }

  render() {
    const b = this.bctx;
    const vw = this.vw;
    const vh = this.vh;

    // 1. Sky gradient (stepped pixel bands for authentic pixel-art feel)
    const { top, bottom, biome } = getSkyPalette(this.currentAltitude);
    const grad = b.createLinearGradient(0, 0, 0, vh);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    b.fillStyle = grad;
    b.fillRect(0, 0, vw, vh);

    // 2. Parallax Biome Scenery
    drawBiomeScenery(b, vw, vh, this.currentAltitude, this.time);

    // 3. Ambient Biome Particles
    this._drawAmbientParticles(b, vw, vh, biome);

    // 4. Wind streaks during fast climb
    const diff = this.targetAltitude - this.currentAltitude;
    if (diff > 18) {
      b.fillStyle = 'rgba(255, 250, 224, 0.45)';
      for (let i = 0; i < 10; i++) {
        const lx = Math.round(((i * 37 + this.time * 25) % vw));
        const ly = Math.round(((i * 59 + this.time * 220) % vh));
        b.fillRect(lx, ly, 1, 7);
      }
    }

    // 5. Burst particles
    for (const bp of this.burstParticles) {
      b.globalAlpha = Math.max(0, bp.life);
      b.fillStyle = bp.color;
      b.fillRect(Math.round(bp.x), Math.round(bp.y), bp.size, bp.size);
    }
    b.globalAlpha = 1;

    // 6. Live Mythological Dragon Avatar in the upper-center sky
    const dragonX = Math.round(vw * 0.5);
    const dragonY = Math.round(vh * this.dragonYRatio);
    drawDragon(b, dragonX, dragonY, this.activeTierId, this.time, {
      unit: 1,
      direction: 1
    });

    // 7. Upscale buffer crisply onto full-bleed canvas
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);
  }

  _drawAmbientParticles(b, vw, vh, biome) {
    const type = biome.particleType;
    const colorMap = {
      petals: '#ffc7d4',
      leaves: '#94e88b',
      mist: 'rgba(255, 248, 230, 0.5)',
      embers: '#ffb35c',
      clouds: 'rgba(255, 236, 224, 0.55)',
      stars: '#d9ecff'
    };
    b.fillStyle = colorMap[type] || '#ffffff';

    for (const p of this.particles) {
      const px = Math.round(p.x * vw);
      const py = Math.round(p.y * vh);
      if (type === 'mist' || type === 'clouds') {
        b.fillRect(px, py, p.size * 3, 1);
      } else {
        b.fillRect(px, py, p.size, p.size);
      }
    }
  }
}
