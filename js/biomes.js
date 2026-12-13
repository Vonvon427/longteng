// 6 Chinese vertical biomes from 0m to 7000m+ in pixel art

export const BIOMES = [
  {
    id: 'jiangnan',
    minAlt: 0,
    maxAlt: 1000,
    hanzi: '江南水乡',
    name: "Villages d'eau du Jiangnan",
    skyTop: '#5697ad',
    skyBottom: '#f2c89c',
    mountainFar: '#6b9496',
    mountainNear: '#395d63',
    accent: '#c83e2b',
    particleType: 'petals'
  },
  {
    id: 'bamboo',
    minAlt: 1000,
    maxAlt: 2000,
    hanzi: '梯田竹林',
    name: 'Rizières & Bambouseraie',
    skyTop: '#4aa38b',
    skyBottom: '#d7efd1',
    mountainFar: '#3f7d64',
    mountainNear: '#235340',
    accent: '#8ee08a',
    particleType: 'leaves'
  },
  {
    id: 'guilin',
    minAlt: 2000,
    maxAlt: 3200,
    hanzi: '桂林山峰',
    name: 'Pics karstiques de Guilin',
    skyTop: '#2e6b82',
    skyBottom: '#e5c994',
    mountainFar: '#46707a',
    mountainNear: '#25424a',
    accent: '#fff5e0',
    particleType: 'mist'
  },
  {
    id: 'greatwall',
    minAlt: 3200,
    maxAlt: 4500,
    hanzi: '长城戈壁',
    name: 'Grande Muraille & Gobi',
    skyTop: '#7f332c',
    skyBottom: '#f0a55b',
    mountainFar: '#99573b',
    mountainNear: '#5e3322',
    accent: '#ffd369',
    particleType: 'embers'
  },
  {
    id: 'huangshan',
    minAlt: 4500,
    maxAlt: 5800,
    hanzi: '黄山云海',
    name: 'Montagnes sacrées & Nuages',
    skyTop: '#1d274d',
    skyBottom: '#cf7478',
    mountainFar: '#353e63',
    mountainNear: '#1c2238',
    accent: '#f7ca77',
    particleType: 'clouds'
  },
  {
    id: 'tiangong',
    minAlt: 5800,
    maxAlt: 8848,
    hanzi: '雪域天宫',
    name: 'Sommets du Tibet & Palais céleste',
    skyTop: '#0b1024',
    skyBottom: '#1c3354',
    mountainFar: '#2c466b',
    mountainNear: '#192a45',
    accent: '#f4c542',
    particleType: 'stars'
  }
];

export function getBiomeForAltitude(altitude) {
  for (let i = BIOMES.length - 1; i >= 0; i--) {
    if (altitude >= BIOMES[i].minAlt) {
      return BIOMES[i];
    }
  }
  return BIOMES[0];
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColor(hexA, hexB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r},${g},${b})`;
}

/**
 * Computes smoothly blended sky colors across altitude transitions.
 */
export function getSkyPalette(altitude) {
  const idx = BIOMES.findIndex((b, i) =>
    i === BIOMES.length - 1 ? true : altitude < BIOMES[i + 1].minAlt
  );
  const current = BIOMES[Math.max(0, idx)];
  const next = BIOMES[Math.min(BIOMES.length - 1, idx + 1)];

  if (current === next) {
    return {
      top: current.skyTop,
      bottom: current.skyBottom,
      biome: current
    };
  }

  const span = Math.max(200, next.minAlt - current.minAlt);
  const progress = Math.max(0, Math.min(1, (altitude - current.minAlt) / span));
  // Ease transition mostly in top 35% of the zone so each biome feels distinct
  const blend = Math.max(0, (progress - 0.65) / 0.35);

  return {
    top: lerpColor(current.skyTop, next.skyTop, blend),
    bottom: lerpColor(current.skyBottom, next.skyBottom, blend),
    biome: current
  };
}

/**
 * Draw layered pixel-art scenery for an explicit biome onto virtual pixel grid (vw x vh).
 */
export function drawBiomeSceneryForBiome(ctx, vw, vh, biome, altitude, time, extraOffsetY = 0) {
  const zoneSpan = Math.max(800, biome.maxAlt - biome.minAlt);
  const localProgress = Math.max(0, Math.min(1.2, (altitude - biome.minAlt) / zoneSpan));
  const parallaxY = Math.round(localProgress * 22);

  ctx.save();
  if (extraOffsetY) {
    ctx.translate(0, Math.round(extraOffsetY));
  }

  // Sun or Moon celestial body
  drawCelestialBody(ctx, vw, vh, biome, altitude, time);

  // Far ridge silhouette
  drawMountains(ctx, vw, vh, biome.mountainFar, 0.66, 18, 0.045, 1.3, parallaxY * 0.4, biome.id === 'guilin');

  // Biome-specific mid/foreground pixel art
  switch (biome.id) {
    case 'jiangnan':
      drawJiangnan(ctx, vw, vh, parallaxY, time);
      break;
    case 'bamboo':
      drawBambooTerraces(ctx, vw, vh, parallaxY, time);
      break;
    case 'guilin':
      drawGuilinKarsts(ctx, vw, vh, parallaxY, time);
      break;
    case 'greatwall':
      drawGreatWall(ctx, vw, vh, parallaxY, time);
      break;
    case 'huangshan':
      drawHuangshan(ctx, vw, vh, parallaxY, time);
      break;
    case 'tiangong':
    default:
      drawTiangong(ctx, vw, vh, altitude, parallaxY, time);
      break;
  }

  ctx.restore();
}

/**
 * Draw layered pixel-art scenery for a biome onto virtual pixel grid (vw x vh).
 */
export function drawBiomeScenery(ctx, vw, vh, altitude, time) {
  const biome = getBiomeForAltitude(altitude);
  drawBiomeSceneryForBiome(ctx, vw, vh, biome, altitude, time, 0);
}

function drawCelestialBody(ctx, vw, vh, biome, altitude, time) {
  if (biome.id === 'tiangong') {
    // Twinkling starry sky + aurora ribbons
    for (let i = 0; i < 48; i++) {
      const sx = (i * 53 + 17) % vw;
      const sy = (i * 29 + 11) % Math.floor(vh * 0.72);
      const blink = Math.sin(time * 2.2 + i * 1.7) > 0.35;
      ctx.fillStyle = blink ? '#fff6c7' : 'rgba(255,246,199,0.45)';
      ctx.fillRect(sx, sy, 1, 1);
    }
    // Celadon-gold aurora pixel bands
    for (let x = 0; x < vw; x += 2) {
      const y = Math.round(vh * 0.22 + Math.sin(x * 0.06 + time * 0.9) * 5);
      ctx.fillStyle = 'rgba(62, 185, 145, 0.28)';
      ctx.fillRect(x, y, 2, 4);
      ctx.fillStyle = 'rgba(244, 197, 66, 0.16)';
      ctx.fillRect(x, y - 2, 2, 2);
    }
    // Crescent/Full Moon
    const mx = Math.round(vw * 0.8);
    const my = Math.round(vh * 0.18);
    ctx.fillStyle = '#fff5cf';
    ctx.fillRect(mx - 6, my - 6, 12, 12);
    ctx.fillStyle = '#ffe999';
    ctx.fillRect(mx - 5, my - 5, 10, 10);
  } else if (biome.id === 'huangshan') {
    // Stars emerging at top
    for (let i = 0; i < 20; i++) {
      const sx = (i * 67 + 9) % vw;
      const sy = (i * 19 + 5) % Math.floor(vh * 0.32);
      ctx.fillStyle = 'rgba(255,244,210,0.55)';
      ctx.fillRect(sx, sy, 1, 1);
    }
    const sx = Math.round(vw * 0.76);
    const sy = Math.round(vh * 0.3);
    ctx.fillStyle = '#ffbf70';
    ctx.fillRect(sx - 6, sy - 6, 12, 12);
  } else {
    // Warm sun / morning sun disc
    const sx = Math.round(vw * 0.78);
    const sy = Math.round(vh * (biome.id === 'greatwall' ? 0.34 : 0.22));
    ctx.fillStyle = biome.id === 'greatwall' ? '#ff7c3a' : '#fff1bf';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = biome.id === 'greatwall' ? '#ffd073' : '#fff9df';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);
  }
}

function drawMountains(ctx, vw, vh, color, baseRatio, amp, freq, phase, yShift, steep) {
  ctx.fillStyle = color;
  const baseY = Math.round(vh * baseRatio + yShift);
  for (let x = 0; x < vw; x++) {
    const raw =
      Math.sin(x * freq + phase) * 0.55 +
      Math.sin(x * freq * 2.3 + phase * 2) * 0.3 +
      Math.cos(x * freq * 0.5) * 0.15;
    const shape = steep ? Math.pow(Math.abs(raw), 0.75) * Math.sign(raw) : raw;
    const h = Math.round(baseY - Math.abs(shape) * amp);
    ctx.fillRect(x, h, 1, vh - h);
  }
}

function drawJiangnan(ctx, vw, vh, pY, time) {
  const waterY = Math.round(vh * 0.78 + pY * 0.6);
  // Canal water
  ctx.fillStyle = '#2c687a';
  ctx.fillRect(0, waterY, vw, vh - waterY);
  // Shimmering water lines
  ctx.fillStyle = '#7fc2cf';
  for (let i = 0; i < 12; i++) {
    const wx = ((i * 31 + Math.floor(time * 6)) % (vw - 12));
    const wy = waterY + 4 + (i % 4) * 5;
    if (wy < vh) ctx.fillRect(wx, wy, 7, 1);
  }

  // White-wall Jiangnan houses & dark upturned roofs along left & right
  const housePositions = [Math.round(vw * 0.1), Math.round(vw * 0.26), Math.round(vw * 0.74)];
  for (const hx of housePositions) {
    const hy = waterY - 14;
    // White walls
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(hx, hy, 22, 14);
    // Wooden door / window
    ctx.fillStyle = '#5e3422';
    ctx.fillRect(hx + 8, hy + 6, 5, 8);
    // Curved dark tile roof
    ctx.fillStyle = '#1f283b';
    ctx.fillRect(hx - 3, hy - 3, 28, 3);
    ctx.fillRect(hx - 4, hy - 4, 3, 2);
    ctx.fillRect(hx + 23, hy - 4, 3, 2);
    ctx.fillRect(hx + 1, hy - 6, 20, 3);
    // Swaying red lantern
    const sway = Math.round(Math.sin(time * 3 + hx) * 1);
    ctx.fillStyle = '#c83e2b';
    ctx.fillRect(hx + 2 + sway, hy + 1, 3, 4);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(hx + 3 + sway, hy + 2, 1, 2);
  }

  // Stone arch bridge in center
  const bx = Math.round(vw * 0.45);
  const by = waterY - 6;
  ctx.fillStyle = '#9aa1a8';
  ctx.fillRect(bx, by, 30, 6);
  ctx.fillRect(bx + 4, by - 3, 22, 3);
  ctx.fillStyle = '#2c687a';
  ctx.fillRect(bx + 8, by + 1, 14, 5);
}

function drawBambooTerraces(ctx, vw, vh, pY, time) {
  // Flooded rice terraces in layered steps
  const terraceColors = ['#2e6e58', '#3c856b', '#4d9c7e', '#65b394'];
  for (let t = 0; t < 4; t++) {
    const ty = Math.round(vh * (0.72 + t * 0.07) + pY * 0.5);
    ctx.fillStyle = terraceColors[t];
    for (let x = 0; x < vw; x++) {
      const wave = Math.round(Math.sin(x * 0.04 + t * 1.4) * 3);
      ctx.fillRect(x, ty + wave, 1, vh - (ty + wave));
    }
    // Water sky reflection band
    ctx.fillStyle = 'rgba(215, 244, 222, 0.35)';
    for (let x = 0; x < vw; x += 2) {
      const wave = Math.round(Math.sin(x * 0.04 + t * 1.4) * 3);
      ctx.fillRect(x, ty + wave + 2, 1, 1);
    }
  }

  // Swaying bamboo stalks framing left and right edges
  const stalks = [6, 13, 21, vw - 22, vw - 14, vw - 7];
  for (let idx = 0; idx < stalks.length; idx++) {
    const baseX = stalks[idx];
    const h = 48 + (idx % 3) * 14;
    for (let y = 0; y < h; y++) {
      const sway = Math.round(Math.sin(time * 2 + idx) * (y / h) * 2.5);
      const sy = vh - y;
      const sx = baseX + sway;
      ctx.fillStyle = y % 9 === 0 ? '#a8e094' : '#26693d';
      ctx.fillRect(sx, sy, 2, 1);
      if (y % 14 === 5 && y > 18) {
        ctx.fillStyle = '#5ab868';
        const dir = idx < 3 ? 1 : -1;
        ctx.fillRect(sx + dir * 2, sy, 5, 1);
        ctx.fillRect(sx + dir * 3, sy - 1, 3, 1);
      }
    }
  }
}

function drawGuilinKarsts(ctx, vw, vh, pY, time) {
  // Dramatic steep karst pillars
  const pillars = [
    { x: 0.08, w: 24, h: 64 },
    { x: 0.24, w: 18, h: 82 },
    { x: 0.44, w: 28, h: 58 },
    { x: 0.67, w: 22, h: 88 },
    { x: 0.86, w: 26, h: 70 }
  ];

  for (const pil of pillars) {
    const px = Math.round(vw * pil.x);
    const topY = Math.round(vh - pil.h + pY * 0.4);
    ctx.fillStyle = '#24424a';
    for (let y = topY; y < vh; y++) {
      const progress = (y - topY) / pil.h;
      const halfW = Math.round(3 + progress * (pil.w * 0.55));
      ctx.fillRect(px - halfW, y, halfW * 2, 1);
    }
  }

  // Tiny cliff pavilion silhouette on the tallest karst
  const pavX = Math.round(vw * 0.67);
  const pavY = Math.round(vh - 88 + pY * 0.4);
  ctx.fillStyle = '#182b30';
  ctx.fillRect(pavX - 3, pavY - 4, 6, 4);
  ctx.fillStyle = '#c83e2b';
  ctx.fillRect(pavX - 5, pavY - 6, 10, 2);

  // Horizontal mist bands
  ctx.fillStyle = 'rgba(247, 240, 224, 0.34)';
  const mistShift = Math.round(Math.sin(time * 0.6) * 8);
  ctx.fillRect(10 + mistShift, Math.round(vh * 0.72), Math.round(vw * 0.45), 4);
  ctx.fillRect(Math.round(vw * 0.4) - mistShift, Math.round(vh * 0.82), Math.round(vw * 0.5), 5);

  // Gliding pixel cranes
  for (let c = 0; c < 2; c++) {
    const cx = Math.round(((time * (10 + c * 4) + c * 90) % (vw + 24)) - 12);
    const cy = Math.round(vh * (0.28 + c * 0.12) + Math.sin(time * 2 + c) * 3);
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(cx, cy, 4, 1);
    const wing = Math.sin(time * 6 + c) > 0 ? -1 : 1;
    ctx.fillRect(cx + 1, cy + wing, 2, 1);
  }
}

function drawGreatWall(ctx, vw, vh, pY, time) {
  // Ochre desert ridge
  const baseY = Math.round(vh * 0.76 + pY * 0.4);
  ctx.fillStyle = '#6e3924';
  for (let x = 0; x < vw; x++) {
    const ridgeY = Math.round(baseY - Math.sin(x * 0.035) * 14 - Math.cos(x * 0.08) * 5);
    ctx.fillRect(x, ridgeY, 1, vh - ridgeY);
  }

  // Crenelated Great Wall snaking across the ridge
  for (let x = 0; x < vw; x++) {
    const wy = Math.round(baseY - 4 - Math.sin(x * 0.035) * 14 - Math.cos(x * 0.08) * 5);
    ctx.fillStyle = '#997d65';
    ctx.fillRect(x, wy, 1, 7);
    ctx.fillStyle = '#c4a889';
    ctx.fillRect(x, wy, 1, 2);
    // Battlements
    if (x % 4 < 2) {
      ctx.fillStyle = '#d9be9f';
      ctx.fillRect(x, wy - 2, 1, 2);
    }
  }

  // Watchtowers (烽火台) with beacon fire
  for (const frac of [0.22, 0.74]) {
    const tx = Math.round(vw * frac);
    const ty = Math.round(baseY - 12 - Math.sin(tx * 0.035) * 14 - Math.cos(tx * 0.08) * 5);
    ctx.fillStyle = '#7a604b';
    ctx.fillRect(tx - 6, ty, 12, 12);
    ctx.fillStyle = '#b89b80';
    ctx.fillRect(tx - 7, ty - 2, 14, 2);
    // Warm beacon fire flickering
    const flicker = Math.sin(time * 10 + tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#ff6a2b';
    ctx.fillRect(tx - 2, ty - 5 - flicker, 4, 3 + flicker);
    ctx.fillStyle = '#ffe173';
    ctx.fillRect(tx - 1, ty - 4, 2, 2);
  }
}

function drawHuangshan(ctx, vw, vh, pY, time) {
  // Craggy dark granite spires
  const peaks = [
    { x: 0.15, w: 34, h: 74 },
    { x: 0.52, w: 42, h: 92 },
    { x: 0.84, w: 32, h: 78 }
  ];
  for (const pk of peaks) {
    const px = Math.round(vw * pk.x);
    const topY = Math.round(vh - pk.h + pY * 0.35);
    ctx.fillStyle = '#1d243b';
    for (let y = topY; y < vh; y++) {
      const t = (y - topY) / pk.h;
      const hw = Math.round(2 + t * (pk.w * 0.6));
      ctx.fillRect(px - hw, y, hw * 2, 1);
    }
  }

  // Welcoming Pine (迎客松) on left cliff
  const pineX = Math.round(vw * 0.15);
  const pineY = Math.round(vh - 74 + pY * 0.35);
  ctx.fillStyle = '#4f3528';
  ctx.fillRect(pineX, pineY - 7, 2, 7);
  ctx.fillRect(pineX + 2, pineY - 5, 7, 2);
  ctx.fillStyle = '#1b5742';
  ctx.fillRect(pineX - 4, pineY - 9, 10, 3);
  ctx.fillRect(pineX + 3, pineY - 7, 9, 3);

  // Hanging temple roof on central peak
  const temX = Math.round(vw * 0.52);
  const temY = Math.round(vh - 92 + pY * 0.35);
  ctx.fillStyle = '#e6c585';
  ctx.fillRect(temX - 5, temY - 5, 10, 5);
  ctx.fillStyle = '#c83e2b';
  ctx.fillRect(temX - 7, temY - 7, 14, 2);

  // Sea of Clouds (云海) with golden sunlight rim
  const cloudBase = Math.round(vh * 0.8 + pY * 0.25);
  const drift = Math.round(Math.sin(time * 0.8) * 6);
  ctx.fillStyle = '#f2b885';
  for (let x = 0; x < vw; x += 4) {
    const bump = Math.round(Math.sin((x + drift) * 0.11) * 4);
    ctx.fillRect(x, cloudBase + bump - 1, 4, 2);
  }
  ctx.fillStyle = '#f7e6dc';
  for (let x = 0; x < vw; x += 2) {
    const bump = Math.round(Math.sin((x + drift) * 0.11) * 4);
    ctx.fillRect(x, cloudBase + bump + 1, 2, vh - cloudBase);
  }
}

function drawTiangong(ctx, vw, vh, altitude, pY, time) {
  // Snow-capped Qomolangma / Tibetan peaks
  const baseY = Math.round(vh * 0.84 + pY * 0.3);
  for (let x = 0; x < vw; x++) {
    const h = Math.round(Math.abs(Math.sin(x * 0.045) * 26 + Math.cos(x * 0.1) * 10));
    const py = baseY - h;
    ctx.fillStyle = '#1c3152';
    ctx.fillRect(x, py, 1, vh - py);
    // Snow cap on upper 40%
    if (h > 14) {
      const snowH = Math.round((h - 12) * 0.65);
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(x, py, 1, snowH);
    }
  }

  // Celestial Palace (天宫) emerges brightly as player nears 6300m-7000m+
  const palaceAlpha = Math.max(0.28, Math.min(1, (altitude - 5800) / 800));
  ctx.save();
  ctx.globalAlpha = palaceAlpha;
  const cx = Math.round(vw * 0.5);
  const cy = Math.round(vh * 0.32 + Math.sin(time * 1.4) * 2);

  // Cloud platform
  ctx.fillStyle = '#fff3d1';
  ctx.fillRect(cx - 28, cy + 8, 56, 5);
  ctx.fillRect(cx - 22, cy + 12, 44, 3);

  // Golden Gate & Pagoda Halls
  ctx.fillStyle = '#c83e2b';
  ctx.fillRect(cx - 14, cy - 4, 28, 12);
  ctx.fillStyle = '#f4c542';
  // Tiered roofs
  ctx.fillRect(cx - 18, cy - 6, 36, 2);
  ctx.fillRect(cx - 12, cy - 12, 24, 6);
  ctx.fillRect(cx - 15, cy - 14, 30, 2);
  ctx.fillRect(cx - 6, cy - 20, 12, 6);
  ctx.fillRect(cx - 8, cy - 22, 16, 2);
  ctx.fillRect(cx - 1, cy - 26, 2, 4);
  // Glowing golden doorway
  ctx.fillStyle = '#fff5bd';
  ctx.fillRect(cx - 3, cy + 1, 6, 7);
  ctx.restore();
}
