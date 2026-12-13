// 6 Chinese vertical biomes from 0m to 7000m+ in pixel art

export const BIOMES = [
  {
    id: 'jiangnan',
    minAlt: 0,
    maxAlt: 1000,
    hanzi: '江南水乡',
    name: "Villages d'eau du Jiangnan",
    skyTop: '#285c82',
    skyMid: '#6ba8b5',
    skyBottom: '#f7cfa0',
    mountainFar: '#598596',
    mountainNear: '#2d5763',
    accent: '#f06a4d',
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

function parseColor(col) {
  if (typeof col === 'string' && col.startsWith('rgb')) {
    const parts = col.match(/\d+/g);
    if (parts && parts.length >= 3) {
      return [Number(parts[0]), Number(parts[1]), Number(parts[2])];
    }
  }
  const clean = String(col || '#000000').replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColor(colA, colB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = parseColor(colA);
  const [r2, g2, b2] = parseColor(colB);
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

  const curMid = current.skyMid || lerpColor(current.skyTop, current.skyBottom, 0.5);
  if (current === next) {
    return {
      top: current.skyTop,
      mid: curMid,
      bottom: current.skyBottom,
      biome: current
    };
  }

  const nextMid = next.skyMid || lerpColor(next.skyTop, next.skyBottom, 0.5);
  const span = Math.max(200, next.minAlt - current.minAlt);
  const progress = Math.max(0, Math.min(1, (altitude - current.minAlt) / span));
  // Ease transition mostly in top 35% of the zone so each biome feels distinct
  const blend = Math.max(0, (progress - 0.65) / 0.35);

  return {
    top: lerpColor(current.skyTop, next.skyTop, blend),
    mid: lerpColor(curMid, nextMid, blend),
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

  // Far ridge silhouette (Jiangnan renders its own multi-layered Shanshui horizons)
  if (biome.id !== 'jiangnan') {
    drawMountains(ctx, vw, vh, biome.mountainFar, 0.66, 18, 0.045, 1.3, parallaxY * 0.4, biome.id === 'guilin');
  }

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
  } else if (biome.id === 'jiangnan') {
    // Warm golden-apricot dawn glow behind distant peaks
    if (typeof ctx.createLinearGradient === 'function') {
      const yTop = Math.round(vh * 0.22);
      const yMid = Math.round(vh * 0.56);
      const dawnGrad = ctx.createLinearGradient(0, yTop, 0, yMid);
      dawnGrad.addColorStop(0, 'rgba(248, 207, 155, 0)');
      dawnGrad.addColorStop(0.55, 'rgba(250, 208, 152, 0.36)');
      dawnGrad.addColorStop(1, 'rgba(250, 208, 152, 0.72)');
      ctx.fillStyle = dawnGrad;
      ctx.fillRect(0, yTop, vw, yMid - yTop);
      ctx.fillStyle = 'rgba(247, 207, 160, 0.85)';
      ctx.fillRect(0, yMid, vw, vh - yMid);
    }

    // Soft dawn clouds drifting gently across upper sky
    const cloudConfigs = [
      { baseX: 0.12, y: 0.14, w: 28, speed: 1.6 },
      { baseX: 0.44, y: 0.10, w: 34, speed: 1.2 },
      { baseX: 0.68, y: 0.28, w: 26, speed: 1.9 },
      { baseX: 0.26, y: 0.33, w: 30, speed: 1.4 }
    ];
    for (const c of cloudConfigs) {
      const cx = Math.round(((c.baseX * vw + time * c.speed) % (vw + 48)) - 24);
      const cy = Math.round(vh * c.y);
      ctx.fillStyle = 'rgba(232, 185, 156, 0.48)';
      ctx.fillRect(cx + 2, cy + 4, c.w - 4, 3);
      ctx.fillStyle = 'rgba(255, 246, 232, 0.72)';
      ctx.fillRect(cx, cy + 2, c.w, 3);
      ctx.fillRect(cx + 5, cy, c.w - 11, 3);
    }

    // Layered glowing dawn sun
    const sx = Math.round(vw * 0.77);
    const sy = Math.round(vh * 0.21);
    ctx.fillStyle = 'rgba(255, 224, 150, 0.14)';
    ctx.fillRect(sx - 15, sy - 15, 30, 30);
    ctx.fillStyle = 'rgba(255, 230, 168, 0.26)';
    ctx.fillRect(sx - 11, sy - 11, 22, 22);
    ctx.fillStyle = 'rgba(255, 224, 152, 0.22)';
    ctx.fillRect(sx - 22, sy - 1, 44, 2);
    ctx.fillStyle = '#ffd68a';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#fff8dc';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);

    // 3 animated red-crowned cranes gliding across the upper sky
    for (let i = 0; i < 3; i++) {
      const bx = Math.round(((i * 34 + 18 + time * (3.2 + i * 0.4)) % (vw + 24)) - 12);
      const by = Math.round(vh * (0.17 + i * 0.045) + Math.sin(time * 2.2 + i * 1.6) * 2);
      const wing = Math.sin(time * 5.4 + i * 1.9) > 0 ? -1 : 1;
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(bx - 1, by, 4, 1);
      ctx.fillRect(bx + 3, by - 1, 1, 1); // crane neck/head
      ctx.fillStyle = '#243045';
      ctx.fillRect(bx - 2, by + wing, 2, 1);
      ctx.fillRect(bx + 1, by + wing, 2, 1);
      ctx.fillStyle = '#d43d28';
      ctx.fillRect(bx + 3, by - 2, 1, 1); // red crown pixel
    }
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

function mountainYAt(x, vh, baseRatio, amp, freq, phase, yShift, steep) {
  const baseY = Math.round(vh * baseRatio + yShift);
  const raw =
    Math.sin(x * freq + phase) * 0.55 +
    Math.sin(x * freq * 2.3 + phase * 2) * 0.3 +
    Math.cos(x * freq * 0.5) * 0.15;
  const shape = steep ? Math.pow(Math.abs(raw), 0.75) * Math.sign(raw) : raw;
  return Math.round(baseY - Math.abs(shape) * amp);
}

function drawMountains(ctx, vw, vh, color, baseRatio, amp, freq, phase, yShift, steep) {
  ctx.fillStyle = color;
  for (let x = 0; x < vw; x++) {
    const h = mountainYAt(x, vh, baseRatio, amp, freq, phase, yShift, steep);
    ctx.fillRect(x, h, 1, vh - h);
  }
}

function drawPixelPine(ctx, x, y, darkCol, lightCol) {
  ctx.fillStyle = '#3d281c';
  ctx.fillRect(x, y - 3, 2, 5);
  ctx.fillStyle = darkCol;
  ctx.fillRect(x - 3, y - 5, 8, 2);
  ctx.fillRect(x - 2, y - 8, 6, 3);
  ctx.fillRect(x - 1, y - 10, 4, 2);
  ctx.fillStyle = lightCol;
  ctx.fillRect(x - 1, y - 9, 2, 2);
  ctx.fillRect(x - 2, y - 6, 3, 1);
}

function drawPeachBlossomTree(ctx, x, y) {
  ctx.fillStyle = '#4f3124';
  ctx.fillRect(x, y - 4, 2, 6);
  ctx.fillStyle = '#e87aa0';
  ctx.fillRect(x - 3, y - 7, 8, 4);
  ctx.fillRect(x - 2, y - 9, 6, 3);
  ctx.fillStyle = '#ffc7d9';
  ctx.fillRect(x - 2, y - 8, 4, 2);
  ctx.fillRect(x + 2, y - 6, 2, 2);
}

function drawJiangnanPagoda(ctx, cx, baseY, time) {
  // Natural stepped jade-teal hillock + trim 2px stone terrace plinth
  ctx.fillStyle = '#3b6a77';
  ctx.fillRect(cx - 14, baseY + 1, 28, 7);
  ctx.fillRect(cx - 12, baseY - 1, 24, 3);
  ctx.fillStyle = '#2f5a66';
  ctx.fillRect(cx - 13, baseY + 4, 26, 4);
  ctx.fillStyle = '#8b939c';
  ctx.fillRect(cx - 10, baseY - 3, 20, 2);
  ctx.fillStyle = '#5c6570';
  ctx.fillRect(cx - 11, baseY - 1, 22, 1);

  // Golden spire at top
  const tiers = 5;
  let y = baseY - 3;
  for (let t = 0; t < tiers; t++) {
    const w = 14 - t * 2;
    const h = 6;
    const left = Math.round(cx - w / 2);

    // Warm cream & vermilion pagoda wall
    ctx.fillStyle = '#f2e6cf';
    ctx.fillRect(left, y - h, w, h);
    ctx.fillStyle = '#b8402e';
    ctx.fillRect(left + 1, y - h + 1, Math.max(1, w - 2), h - 2);

    // Glowing lantern window
    ctx.fillStyle = '#ffe07d';
    ctx.fillRect(cx - 1, y - 4, 2, 3);

    // Upturned slate eaves overhanging each story
    const ew = w + 6;
    const eLeft = Math.round(cx - ew / 2);
    ctx.fillStyle = '#1c2538';
    ctx.fillRect(eLeft, y - h - 2, ew, 2);
    ctx.fillRect(eLeft - 1, y - h - 3, 2, 1);
    ctx.fillRect(eLeft + ew - 1, y - h - 3, 2, 1);
    ctx.fillStyle = '#33425e';
    ctx.fillRect(eLeft + 2, y - h - 3, ew - 4, 1);

    // Swaying corner lantern spark
    const flicker = Math.sin(time * 4 + t) > 0 ? '#ffd859' : '#ff8c42';
    ctx.fillStyle = flicker;
    ctx.fillRect(eLeft, y - h, 1, 1);
    ctx.fillRect(eLeft + ew - 1, y - h, 1, 1);

    y -= h + 2;
  }

  // Tall golden finial spire
  ctx.fillStyle = '#f4c542';
  ctx.fillRect(cx - 1, y - 7, 2, 7);
  ctx.fillStyle = '#fff5bd';
  ctx.fillRect(cx - 1, y - 9, 2, 2);
}

function drawJiangnanPavilion(ctx, cx, baseY) {
  // Natural stepped hillock + trim 2px stone terrace plinth
  ctx.fillStyle = '#3b6a77';
  ctx.fillRect(cx - 13, baseY, 26, 6);
  ctx.fillStyle = '#2f5a66';
  ctx.fillRect(cx - 12, baseY + 3, 24, 3);
  ctx.fillStyle = '#8b939c';
  ctx.fillRect(cx - 9, baseY - 2, 18, 2);
  ctx.fillStyle = '#5c6570';
  ctx.fillRect(cx - 10, baseY, 20, 1);
  // Crimson pillars
  ctx.fillStyle = '#a83424';
  ctx.fillRect(cx - 6, baseY - 9, 2, 7);
  ctx.fillRect(cx + 4, baseY - 9, 2, 7);
  // Warm interior lantern glow
  ctx.fillStyle = '#ffdf78';
  ctx.fillRect(cx - 1, baseY - 8, 2, 2);
  // Double upturned curved roof
  ctx.fillStyle = '#1c2538';
  ctx.fillRect(cx - 10, baseY - 11, 20, 2);
  ctx.fillRect(cx - 11, baseY - 12, 2, 1);
  ctx.fillRect(cx + 9, baseY - 12, 2, 1);
  ctx.fillRect(cx - 7, baseY - 14, 14, 3);
  ctx.fillStyle = '#f4c542';
  ctx.fillRect(cx - 1, baseY - 16, 2, 2);
}

function drawJiangnan(ctx, vw, vh, pY, time) {
  // Layer 1: Far misty Shanshui peaks + 5 drifting organic Shanshui mist wisps
  drawMountains(ctx, vw, vh, '#648fa0', 0.49, 20, 0.042, 0.8, pY * 0.25, false);
  const mistWisps = [
    { baseX: 0.05, y: 0.485, w: 62, speed: 1.4 },
    { baseX: 0.28, y: 0.515, w: 80, speed: 1.0 },
    { baseX: 0.55, y: 0.492, w: 54, speed: 1.6 },
    { baseX: 0.76, y: 0.530, w: 72, speed: 1.2 },
    { baseX: 0.14, y: 0.535, w: 48, speed: 0.9 }
  ];
  for (const m of mistWisps) {
    const span = vw + m.w + 20;
    const mx = Math.round(((m.baseX * vw + time * m.speed) % span) - m.w);
    const my = Math.round(vh * m.y + pY * 0.26);
    ctx.fillStyle = 'rgba(255, 248, 234, 0.16)';
    ctx.fillRect(mx + 6, my - 1, m.w - 12, 6);
    ctx.fillStyle = 'rgba(255, 246, 228, 0.28)';
    ctx.fillRect(mx, my + 1, m.w, 2);
    ctx.fillRect(mx + 12, my, m.w - 24, 4);
  }

  // Layer 2: Mid jade-teal ridges + 5-tier Pagoda (left) + Waterside Pavilion (right) grounded flush on hilltops
  drawMountains(ctx, vw, vh, '#3b6a77', 0.57, 15, 0.052, 2.2, pY * 0.38, false);
  const pagodaX = Math.round(vw * 0.14);
  const pagodaY = mountainYAt(pagodaX, vh, 0.57, 15, 0.052, 2.2, pY * 0.38, false) + 2;
  drawJiangnanPagoda(ctx, pagodaX, pagodaY, time);

  const pavX = Math.round(vw * 0.83);
  const pavY = mountainYAt(pavX, vh, 0.57, 15, 0.052, 2.2, pY * 0.38, false) + 2;
  drawJiangnanPavilion(ctx, pavX, pavY);

  // Layer 3: Near pine-crested riverbanks & peach blossoms anchored to ridge heights
  drawMountains(ctx, vw, vh, '#244b55', 0.65, 11, 0.068, 3.6, pY * 0.48, false);
  const pinePositions = [0.06, 0.31, 0.64];
  for (const r of pinePositions) {
    const tx = Math.round(vw * r);
    const ty = mountainYAt(tx, vh, 0.65, 11, 0.068, 3.6, pY * 0.48, false) + 2;
    drawPixelPine(ctx, tx, ty, '#16383b', '#2b6156');
  }
  const peachPositions = [0.37, 0.91];
  for (const r of peachPositions) {
    const tx = Math.round(vw * r);
    const ty = mountainYAt(tx, vh, 0.65, 11, 0.068, 3.6, pY * 0.48, false) + 2;
    drawPeachBlossomTree(ctx, tx, ty);
  }

  // Layer 4: Canal water & reflections
  const waterY = Math.round(vh * 0.71 + pY * 0.55);
  ctx.fillStyle = '#276277';
  ctx.fillRect(0, waterY, vw, vh - waterY);
  ctx.fillStyle = '#1d4d61';
  ctx.fillRect(0, waterY + Math.max(8, Math.round((vh - waterY) * 0.48)), vw, vh - waterY);

  // Stone canal embankments left & right
  ctx.fillStyle = '#6f7b85';
  ctx.fillRect(0, waterY - 2, vw, 3);
  ctx.fillStyle = '#9aa5ae';
  ctx.fillRect(0, waterY - 2, vw, 1);

  // Dawn sun golden reflection column on canal water
  const sunX = Math.round(vw * 0.77);
  for (let row = 0; row < 8; row++) {
    const ry = waterY + 3 + row * 4;
    if (ry >= vh) break;
    const rw = Math.max(4, 16 - row * 1);
    const rx = sunX - Math.round(rw / 2) + Math.round(Math.sin(time * 2.6 + row) * 2);
    ctx.fillStyle = row % 2 === 0 ? 'rgba(255, 224, 152, 0.55)' : 'rgba(255, 240, 198, 0.35)';
    ctx.fillRect(rx, ry, rw, 1);
  }

  // Animated water ripples
  ctx.fillStyle = '#8cd3de';
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 29 + Math.floor(time * 6.5)) % Math.max(16, vw - 12));
    const wy = waterY + 5 + (i % 5) * 5;
    if (wy < vh) ctx.fillRect(wx, wy, 6 + (i % 3) * 2, 1);
  }

  // Floating lotus lily pads on left and right margins
  const pads = [
    [Math.round(vw * 0.08), waterY + 11],
    [Math.round(vw * 0.13), waterY + 15],
    [Math.round(vw * 0.89), waterY + 12],
    [Math.round(vw * 0.82), waterY + 17]
  ];
  for (let i = 0; i < pads.length; i++) {
    const [lx, ly] = pads[i];
    if (ly + 2 < vh) {
      ctx.fillStyle = '#36825c';
      ctx.fillRect(lx - 3, ly, 6, 2);
      if (i % 2 === 0) {
        ctx.fillStyle = '#ffa6c1';
        ctx.fillRect(lx - 1, ly - 1, 2, 1);
      }
    }
  }

  // Horse-head wall Jiangnan houses (马头墙) with glowing windows & lantern reflections
  const housePositions = [
    Math.round(vw * 0.04),
    Math.round(vw * 0.20),
    Math.round(vw * 0.70),
    Math.round(vw * 0.85)
  ];
  for (let idx = 0; idx < housePositions.length; idx++) {
    const hx = housePositions[idx];
    const hw = idx % 2 === 0 ? 24 : 20;
    const hh = idx % 2 === 0 ? 15 : 13;
    const hy = waterY - hh - 2;

    // Whitewash walls & subtle side shadow
    ctx.fillStyle = '#f6eedb';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.fillStyle = '#ddd0b4';
    ctx.fillRect(hx + hw - 4, hy, 4, hh);

    // Stepped Horse-Head Gable Walls (马头墙) on edges
    ctx.fillStyle = '#f6eedb';
    ctx.fillRect(hx - 2, hy - 3, 3, hh + 3);
    ctx.fillRect(hx + hw - 1, hy - 3, 3, hh + 3);
    ctx.fillStyle = '#1c2538';
    ctx.fillRect(hx - 3, hy - 4, 4, 2);
    ctx.fillRect(hx + hw - 1, hy - 4, 4, 2);

    // Dark curved tile roof
    ctx.fillStyle = '#1c2538';
    ctx.fillRect(hx - 2, hy - 3, hw + 4, 3);
    ctx.fillRect(hx + 2, hy - 6, hw - 4, 3);
    ctx.fillStyle = '#33425e';
    ctx.fillRect(hx + 4, hy - 6, hw - 8, 1);

    // Wooden door & warm glowing lantern windows
    ctx.fillStyle = '#5e3422';
    ctx.fillRect(hx + Math.round(hw * 0.42), hy + hh - 8, 5, 8);
    ctx.fillStyle = '#ffd46e';
    ctx.fillRect(hx + 3, hy + 4, 4, 4);
    ctx.fillRect(hx + hw - 8, hy + 4, 3, 3);

    // Swaying vermilion lantern + glowing water reflection dot below
    const sway = Math.round(Math.sin(time * 3 + hx) * 1);
    const lx = hx + 1 + sway;
    ctx.fillStyle = '#d43d28';
    ctx.fillRect(lx, hy + 1, 3, 4);
    ctx.fillStyle = '#ffe073';
    ctx.fillRect(lx + 1, hy + 2, 1, 2);
    if (waterY + 6 < vh) {
      ctx.fillStyle = 'rgba(255, 160, 72, 0.55)';
      ctx.fillRect(lx, waterY + 3, 3, 1);
      ctx.fillStyle = 'rgba(212, 61, 40, 0.45)';
      ctx.fillRect(lx + 1, waterY + 6, 2, 1);
    }
  }

  // Graceful Stone Moon Bridge in center + reflection
  const bx = Math.round(vw * 0.42);
  const bw = 36;
  const by = waterY - 7;
  ctx.fillStyle = '#878f98';
  ctx.fillRect(bx, by, bw, 7);
  ctx.fillRect(bx + 5, by - 3, bw - 10, 3);
  ctx.fillStyle = '#c5ccd3';
  ctx.fillRect(bx + 2, by - 1, bw - 4, 1);
  ctx.fillRect(bx + 6, by - 4, bw - 12, 1);
  // Stone railing balusters
  for (let p = 2; p <= bw - 3; p += 5) {
    ctx.fillRect(bx + p, by - 5, 1, 2);
  }
  // Open water arch + reflection arc
  ctx.fillStyle = '#205568';
  ctx.fillRect(bx + 10, by + 1, bw - 20, 6);
  ctx.fillRect(bx + 12, by - 1, bw - 24, 2);
  if (waterY + 6 < vh) {
    ctx.fillStyle = 'rgba(197, 204, 211, 0.28)';
    ctx.fillRect(bx + 7, waterY + 2, bw - 14, 1);
    ctx.fillRect(bx + 11, waterY + 4, bw - 22, 1);
  }

  // Gliding traditional black-awning boat (乌篷船)
  const boatX = Math.round(((time * 6.5) % (vw + 34)) - 17);
  const boatY = waterY + 7 + Math.round(Math.sin(time * 2.4) * 1);
  if (boatY + 4 < vh) {
    ctx.fillStyle = '#4f2c1c';
    ctx.fillRect(boatX, boatY, 16, 2);
    ctx.fillRect(boatX - 2, boatY - 1, 3, 1);
    ctx.fillRect(boatX + 15, boatY - 1, 3, 1);
    // Curved dark woven awning canopy
    ctx.fillStyle = '#1b2232';
    ctx.fillRect(boatX + 4, boatY - 4, 8, 4);
    ctx.fillStyle = '#313d54';
    ctx.fillRect(boatX + 5, boatY - 5, 6, 1);
    // Glowing bow lantern & water wake
    ctx.fillStyle = '#ffd25c';
    ctx.fillRect(boatX + 15, boatY - 3, 1, 2);
    ctx.fillStyle = 'rgba(182, 232, 240, 0.65)';
    ctx.fillRect(boatX - 7, boatY + 1, 5, 1);
  }

  // Framing weeping willows along far left and right edges
  const willowSides = [
    { x: 0, dir: 1 },
    { x: vw - 1, dir: -1 }
  ];
  for (const w of willowSides) {
    const trunkTop = Math.round(vh * 0.56 + pY * 0.4);
    ctx.fillStyle = '#3d281c';
    ctx.fillRect(w.dir > 0 ? 0 : vw - 4, trunkTop + 4, 4, 28);
    ctx.fillStyle = '#3e7d5a';
    ctx.fillRect(w.dir > 0 ? 0 : vw - 14, trunkTop, 14, 8);
    ctx.fillStyle = '#64ad76';
    for (let s = 0; s < 5; s++) {
      const fx = w.dir > 0 ? 2 + s * 3 : vw - 3 - s * 3;
      const sway = Math.round(Math.sin(time * 2.1 + s) * 1);
      const len = 10 + (s % 3) * 4;
      ctx.fillRect(fx + sway, trunkTop + 7, 1, len);
    }
  }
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
