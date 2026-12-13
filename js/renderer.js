// Full-bleed pixel-art world renderer with dragon takeoff animation & biome world transitions

import { drawDragon } from './dragons.js?v=5';
import {
  drawBiomeScenery,
  drawBiomeSceneryForBiome,
  getBiomeForAltitude,
  getSkyPalette,
  lerpColor
} from './biomes.js?v=5';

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
    this.lastBiomeObj = getBiomeForAltitude(0);
    this.lastBiomeId = this.lastBiomeObj.id;
    this.announceEnabled = false;

    this.particles = [];
    this.burstParticles = [];
    this.takeoff = null;
    this.rings = [];
    this.trailPuffs = [];
    this.biomeTransition = null;
    this.flashAlpha = 0;
    this.flashColor = '#fff4cc';
    this.shakeTime = 0;
    this.shakeMag = 0;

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

    // Choose virtual pixel width so cubic pixel art looks crisp & balanced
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
    this.lastBiomeObj = getBiomeForAltitude(this.currentAltitude);
    this.lastBiomeId = this.lastBiomeObj.id;
    this.announceEnabled = false;

    this.takeoff = null;
    this.biomeTransition = null;
    this.rings = [];
    this.trailPuffs = [];
    this.flashAlpha = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;

    this.onAltitudeDisplay(Math.round(this.currentAltitude), this.lastBiomeObj);
  }

  summonDragon(tierId, altitudeGain) {
    this.activeTierId = tierId;

    const ringColors = {
      jiaolong: '#7be8cf',
      fucanglong: '#75e898',
      qinglong: '#7ce0ff',
      yinglong: '#ff945c',
      huanglong: '#ffd859'
    };

    if (altitudeGain > 0) {
      const duration = altitudeGain >= 850 ? 1.55 : altitudeGain >= 600 ? 1.35 : 1.15;
      this.takeoff = { elapsed: 0, duration, tierId, gain: altitudeGain };
      this.spawnBurst(tierId);

      // Expanding pixel energy halos around the dragon on launch
      const ringCount = altitudeGain >= 1000 ? 3 : altitudeGain >= 600 ? 2 : 1;
      const baseColor = ringColors[tierId] || '#ffffff';
      for (let i = 0; i < ringCount; i++) {
        this.rings.push({
          delay: i * 0.14,
          age: 0,
          duration: 0.72 + i * 0.08,
          maxRadius: 24 + i * 10 + (altitudeGain >= 850 ? 8 : 0),
          color: i === 1 && altitudeGain >= 1000 ? '#ffffff' : baseColor
        });
      }

      if (altitudeGain >= 600) {
        this.shakeTime = 0.28;
        this.shakeMag = altitudeGain >= 850 ? 2 : 1;
        this.flashAlpha = altitudeGain >= 1000 ? 0.28 : 0.16;
        this.flashColor = altitudeGain >= 1000 ? '#ffe78a' : '#e8f7ff';
      }
    } else if (tierId === 'liyu') {
      // Gentle carp hop with tiny water-droplet splashes
      this.takeoff = { elapsed: 0, duration: 0.72, tierId: 'liyu', gain: 0 };
      for (let i = 0; i < 8; i++) {
        const angle = -Math.PI + (Math.PI * i) / 7 + (Math.random() - 0.5) * 0.2;
        const spd = 12 + Math.random() * 18;
        this.burstParticles.push({
          x: this.vw * 0.5 + (Math.random() - 0.5) * 8,
          y: this.vh * this.dragonYRatio + 3,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 6,
          life: 0.75,
          color: i % 2 === 0 ? '#9ee8ff' : '#ffffff',
          size: 1
        });
      }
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

  _computeTakeoffOffset() {
    if (!this.takeoff) return { dx: 0, dy: 0, surging: false };
    const { elapsed, duration, gain } = this.takeoff;
    const p = Math.max(0, Math.min(1, elapsed / duration));

    if (gain <= 0) {
      // Cute carp hop arc
      return {
        dx: 0,
        dy: -Math.sin(p * Math.PI) * 10,
        surging: false
      };
    }

    const peakLift = Math.min(34, 16 + gain * 0.018);
    if (p < 0.18) {
      const u = p / 0.18;
      const coil = Math.sin(u * Math.PI * 0.5);
      return {
        dx: -5 * coil,
        dy: 5 * coil,
        surging: false
      };
    }
    if (p < 0.60) {
      const u = (p - 0.18) / 0.42;
      const easeOut = 1 - Math.pow(1 - u, 3);
      return {
        dx: -5 + 11 * easeOut,
        dy: 5 - (5 + peakLift) * easeOut,
        surging: true
      };
    }
    const u = (p - 0.60) / 0.40;
    const easeInOut = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    return {
      dx: 6 * (1 - easeInOut),
      dy: -peakLift * (1 - easeInOut),
      surging: u < 0.45
    };
  }

  update(dt) {
    this.time += dt;

    const diff = this.targetAltitude - this.currentAltitude;
    let climbSpeed = 0;
    if (Math.abs(diff) > 0.5) {
      const step = diff * Math.min(1, dt * 2.5);
      this.currentAltitude += step;
      climbSpeed = Math.max(0, step / Math.max(0.001, dt));
    } else {
      this.currentAltitude = this.targetAltitude;
    }

    const biome = getBiomeForAltitude(this.currentAltitude);
    this.onAltitudeDisplay(Math.round(this.currentAltitude), biome);

    if (this.announceEnabled && biome.id !== this.lastBiomeId && this.currentAltitude > 10) {
      const fromBiome = this.lastBiomeObj || getBiomeForAltitude(0);
      this.lastBiomeId = biome.id;
      this.lastBiomeObj = biome;
      this.biomeTransition = {
        elapsed: 0,
        duration: 1.45,
        fromBiome,
        toBiome: biome
      };
      this.flashAlpha = Math.max(this.flashAlpha, 0.22);
      this.flashColor = biome.accent || '#ffe8a8';
      this.onBiomeChange(biome);
    } else if (!this.announceEnabled) {
      this.lastBiomeId = biome.id;
      this.lastBiomeObj = biome;
    }

    // Advance dragon takeoff animation & spawn trailing pixel cloud/spark puffs
    if (this.takeoff) {
      this.takeoff.elapsed += dt;
      const p = this.takeoff.elapsed / this.takeoff.duration;
      if (this.takeoff.gain > 0 && p >= 0.15 && p <= 0.78 && Math.random() < 0.72) {
        const { dx, dy } = this._computeTakeoffOffset();
        const puffColors = {
          jiaolong: '#b8f7e6',
          fucanglong: '#bdf5c9',
          qinglong: '#cbeeff',
          yinglong: '#ffd5a8',
          huanglong: '#fff0a6'
        };
        this.trailPuffs.push({
          x: this.vw * 0.5 + dx - 8 + (Math.random() - 0.5) * 10,
          y: Math.max(22, this.vh * this.dragonYRatio + dy) + 3 + (Math.random() - 0.5) * 5,
          vx: -14 - Math.random() * 14,
          vy: 14 + Math.random() * 20,
          life: 1.0,
          size: Math.random() < 0.45 ? 3 : 2,
          color: Math.random() < 0.35 ? '#ffffff' : (puffColors[this.takeoff.tierId] || '#fff8e6')
        });
      }
      if (this.takeoff.elapsed >= this.takeoff.duration) {
        this.takeoff = null;
      }
    }

    // Advance biome world transition
    if (this.biomeTransition) {
      this.biomeTransition.elapsed += dt;
      if (this.biomeTransition.elapsed >= this.biomeTransition.duration) {
        this.biomeTransition = null;
      }
    }

    // Advance expanding energy rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      if (r.delay > 0) {
        r.delay -= dt;
      } else {
        r.age += dt;
        if (r.age >= r.duration) {
          this.rings.splice(i, 1);
        }
      }
    }

    // Advance trailing takeoff puffs
    for (let i = this.trailPuffs.length - 1; i >= 0; i--) {
      const tp = this.trailPuffs[i];
      tp.x += tp.vx * dt;
      tp.y += tp.vy * dt;
      tp.life -= dt * 1.9;
      if (tp.life <= 0) {
        this.trailPuffs.splice(i, 1);
      }
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.9);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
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

    b.save();
    if (this.shakeTime > 0 && this.shakeMag > 0) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      b.translate(sx, sy);
    }

    // 1. Sky gradient + 2. Parallax Biome Scenery (with world transition blending)
    let activeParticleBiome = getBiomeForAltitude(this.currentAltitude);
    if (this.biomeTransition) {
      const { elapsed, duration, fromBiome, toBiome } = this.biomeTransition;
      const p = Math.max(0, Math.min(1, elapsed / duration));
      const skyT = Math.min(1, Math.max(0, (p - 0.15) / 0.70));
      const top = lerpColor(fromBiome.skyTop, toBiome.skyTop, skyT);
      const fromMid = fromBiome.skyMid || lerpColor(fromBiome.skyTop, fromBiome.skyBottom, 0.5);
      const toMid = toBiome.skyMid || lerpColor(toBiome.skyTop, toBiome.skyBottom, 0.5);
      const mid = lerpColor(fromMid, toMid, skyT);
      const bottom = lerpColor(fromBiome.skyBottom, toBiome.skyBottom, skyT);
      const grad = b.createLinearGradient(0, 0, 0, vh);
      grad.addColorStop(0, top);
      grad.addColorStop(0.54, mid);
      grad.addColorStop(1, bottom);
      b.fillStyle = grad;
      b.fillRect(-4, -4, vw + 8, vh + 8);

      // Outgoing biome descending
      if (p < 0.6) {
        const outT = p / 0.6;
        const outOffset = outT * outT * 46;
        b.globalAlpha = Math.max(0, 1 - p * 1.85);
        drawBiomeSceneryForBiome(b, vw, vh, fromBiome, Math.max(fromBiome.minAlt, this.currentAltitude - 120), this.time, outOffset);
      }

      // Incoming biome rising into frame
      if (p > 0.25) {
        const inU = Math.min(1, (p - 0.25) / 0.75);
        const easeOut = 1 - Math.pow(1 - inU, 3);
        const inOffset = (1 - easeOut) * 26;
        b.globalAlpha = Math.min(1, Math.max(0, (p - 0.25) / 0.55));
        drawBiomeSceneryForBiome(b, vw, vh, toBiome, this.currentAltitude, this.time, inOffset);
      }
      b.globalAlpha = 1;
      activeParticleBiome = toBiome;
    } else {
      const { top, mid, bottom, biome } = getSkyPalette(this.currentAltitude);
      activeParticleBiome = biome;
      const grad = b.createLinearGradient(0, 0, 0, vh);
      grad.addColorStop(0, top);
      if (mid) grad.addColorStop(0.54, mid);
      grad.addColorStop(1, bottom);
      b.fillStyle = grad;
      b.fillRect(-4, -4, vw + 8, vh + 8);

      drawBiomeScenery(b, vw, vh, this.currentAltitude, this.time);
    }

    // 3. Ambient Biome Particles
    this._drawAmbientParticles(b, vw, vh, activeParticleBiome);

    // 3b. Sweeping Pixel Cloud Curtain during world transition
    if (this.biomeTransition) {
      this._drawTransitionClouds(b, vw, vh, this.biomeTransition);
    }

    // 4. Wind streaks during takeoff surge or fast climb
    const diff = this.targetAltitude - this.currentAltitude;
    const { dx: takeDx, dy: takeDy, surging } = this._computeTakeoffOffset();
    if (surging || diff > 15) {
      const streakCount = surging ? 16 : 10;
      const streakSpeed = surging ? 340 : 220;
      b.fillStyle = surging ? 'rgba(255, 252, 232, 0.65)' : 'rgba(255, 250, 224, 0.45)';
      for (let i = 0; i < streakCount; i++) {
        const lx = Math.round((i * 37 + this.time * 25) % vw);
        const ly = Math.round((i * 59 + this.time * streakSpeed) % vh);
        b.fillRect(lx, ly, 1, surging ? 10 : 7);
      }
    }

    // 5. Expanding energy rings & trailing takeoff puffs
    const dragonX = Math.round(vw * 0.5 + takeDx);
    const dragonY = Math.max(26, Math.round(vh * this.dragonYRatio + takeDy));

    for (const r of this.rings) {
      if (r.delay > 0) continue;
      const rp = Math.min(1, r.age / r.duration);
      const rad = Math.round(4 + rp * r.maxRadius);
      b.globalAlpha = Math.max(0, (1 - rp) * 0.85);
      b.fillStyle = r.color;
      // Crisp pixel ring (cardinal & diagonal pixel dots/bars)
      b.fillRect(dragonX - rad, dragonY - Math.round(rad * 0.55), rad * 2, 1);
      b.fillRect(dragonX - rad, dragonY + Math.round(rad * 0.55), rad * 2, 1);
      b.fillRect(dragonX - rad, dragonY - Math.round(rad * 0.55), 1, Math.round(rad * 1.1));
      b.fillRect(dragonX + rad, dragonY - Math.round(rad * 0.55), 1, Math.round(rad * 1.1));
    }
    b.globalAlpha = 1;

    for (const tp of this.trailPuffs) {
      b.globalAlpha = Math.max(0, tp.life * 0.9);
      b.fillStyle = tp.color;
      b.fillRect(Math.round(tp.x), Math.round(tp.y), tp.size, tp.size);
    }
    b.globalAlpha = 1;

    // 6. Burst particles
    for (const bp of this.burstParticles) {
      b.globalAlpha = Math.max(0, bp.life);
      b.fillStyle = bp.color;
      b.fillRect(Math.round(bp.x), Math.round(bp.y), bp.size, bp.size);
    }
    b.globalAlpha = 1;

    // 7. Live Mythological Dragon Avatar in the upper-center sky
    drawDragon(b, dragonX, dragonY, this.activeTierId, this.time, {
      unit: 1,
      direction: 1
    });

    // 8. Brief sky shimmer flash on high-tier launch or biome boundary crossing
    if (this.flashAlpha > 0.01) {
      b.globalAlpha = Math.min(0.35, this.flashAlpha);
      b.fillStyle = this.flashColor || '#fff4cc';
      b.fillRect(-4, -4, vw + 8, vh + 8);
      b.globalAlpha = 1;
    }

    b.restore();

    // 9. Upscale buffer crisply onto full-bleed canvas
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);
  }

  _drawTransitionClouds(b, vw, vh, transition) {
    const p = Math.max(0, Math.min(1, transition.elapsed / transition.duration));
    if (p < 0.04 || p > 0.96) return;

    const curtainY = -28 + p * (vh + 62);
    const fade = p < 0.2 ? p / 0.2 : p > 0.8 ? (1 - p) / 0.2 : 1;
    const accent = transition.toBiome.accent || '#f4c542';

    b.save();
    // Vertical wind streaks piercing through the cloud layer
    b.globalAlpha = fade * 0.55;
    b.fillStyle = '#fff9e6';
    for (let i = 0; i < 12; i++) {
      const wx = Math.round(((i * 29 + 11) % vw));
      const wy = Math.round(curtainY - 18 + (i % 3) * 14);
      b.fillRect(wx, wy, 1, 10);
    }

    // 3 overlapping horizontal bands of blocky pixel clouds
    const puffs = Math.ceil(vw / 18) + 2;
    for (let i = 0; i < puffs; i++) {
      const px = Math.round(i * 18 - 8 + ((i % 2) * 4));
      const wobble = Math.round(Math.sin(i * 1.4 + p * 4) * 4);
      const pw = 22 + (i % 3) * 5;
      const ph = 9 + (i % 2) * 3;
      const py = Math.round(curtainY + wobble);

      // Tinted biome under-glow
      b.globalAlpha = fade * 0.42;
      b.fillStyle = accent;
      b.fillRect(px + 2, py + ph - 2, pw - 4, 4);

      // Soft cream/shadow mid-cloud
      b.globalAlpha = fade * 0.82;
      b.fillStyle = '#e7edf7';
      b.fillRect(px, py + 2, pw, ph);

      // Bright pixel cloud crest
      b.globalAlpha = fade * 0.92;
      b.fillStyle = '#fffdf7';
      b.fillRect(px + 3, py, pw - 6, ph - 3);
    }
    b.restore();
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
