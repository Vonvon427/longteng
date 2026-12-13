// 6 mythological Chinese dragon rarity tiers + fine 16-bit pixel-art anatomical renderer

export const DRAGON_TIERS = [
  {
    id: 'liyu',
    points: 0,
    meters: 0,
    tierLabel: 'Manqué',
    tagClass: 'tag-bronze',
    emoji: '🐟',
    hanzi: '鲤鱼',
    pinyin: 'Lǐyú',
    title: 'Carpe du Fleuve Jaune',
    scale: 0.55,
    lore: "Selon la légende (鲤鱼跃龙门), la carpe doit sauter par-dessus la Porte du Dragon pour se métamorphoser. Réessaie à la prochaine manche !",
    palette: {
      outline: '#161321',
      primary: '#f26b3a',
      secondary: '#b83518',
      highlight: '#ff9e66',
      belly: '#fff4de',
      crest: '#262133',
      eye: '#131b2e',
      glow: '#ffae7a'
    }
  },
  {
    id: 'jiaolong',
    points: 10,
    meters: 100,
    tierLabel: 'Évident',
    tagClass: 'tag-celadon',
    emoji: '🟢',
    hanzi: '蛟龙',
    pinyin: 'Jiāolóng',
    title: 'Dragon des Rivières',
    scale: 0.72,
    lore: "Jeune dragon aquatique sans cornes caché dans les rivières et les brumes. Agile et fuselé, il marque le début de l'ascension.",
    palette: {
      outline: '#0d1d24',
      primary: '#2aa694',
      secondary: '#17625c',
      highlight: '#6be3cc',
      belly: '#c2f7e8',
      crest: '#87f0db',
      eye: '#fff4a8',
      glow: '#7be8cf'
    }
  },
  {
    id: 'fucanglong',
    points: 30,
    meters: 300,
    tierLabel: 'Classique',
    tagClass: 'tag-celadon',
    emoji: '💚',
    hanzi: '伏藏龙',
    pinyin: 'Fúcánglóng',
    title: 'Dragon des Trésors',
    scale: 0.88,
    lore: "Dragon souterrain vêtu d'émeraude et de bronze qui veille sur les métaux précieux et les pierres de jade enfouies sous la Chine.",
    palette: {
      outline: '#0f1c18',
      primary: '#2d9957',
      secondary: '#185932',
      highlight: '#6cd98c',
      belly: '#e6b45c',
      crest: '#f7d274',
      eye: '#fff7b2',
      glow: '#75e898'
    }
  },
  {
    id: 'qinglong',
    points: 60,
    meters: 600,
    tierLabel: 'Rare',
    tagClass: 'tag-azure',
    emoji: '🔵',
    hanzi: '青龙',
    pinyin: 'Qīnglóng',
    title: "Dragon Azur de l'Est",
    scale: 1.05,
    lore: "L'un des Quatre Gardiens cardinaux (四象). Maître du printemps, des vents d'est et de la pluie bienfaisante, il porte une crinière d'argent.",
    palette: {
      outline: '#0e172c',
      primary: '#2691e8',
      secondary: '#155099',
      highlight: '#75d4ff',
      belly: '#bdeeff',
      crest: '#f5fbff',
      eye: '#ffe66d',
      glow: '#7ce0ff'
    }
  },
  {
    id: 'yinglong',
    points: 85,
    meters: 850,
    tierLabel: 'Pépite',
    tagClass: 'tag-vermilion',
    emoji: '🔴',
    hanzi: '应龙',
    pinyin: 'Yìnglóng',
    title: 'Dragon Ailé Primordial',
    scale: 1.25,
    lore: "Dragon antique aux vastes ailes célestes. Il combattit aux côtés de l'Empereur Jaune et traça de sa queue les fleuves de Yu le Grand.",
    palette: {
      outline: '#1f0c14',
      primary: '#d93829',
      secondary: '#871813',
      highlight: '#ff7452',
      belly: '#fad07a',
      crest: '#ffe79e',
      wingMain: '#c42b23',
      wingShade: '#731412',
      wingTrim: '#ffe3a3',
      eye: '#fff8c9',
      glow: '#ff8a54'
    }
  },
  {
    id: 'huanglong',
    points: 100,
    meters: 1000,
    tierLabel: 'Légendaire',
    tagClass: 'tag-gold',
    emoji: '🟡',
    hanzi: '黄龙',
    pinyin: 'Huánglóng',
    title: 'Dragon Jaune Céleste',
    scale: 1.48,
    lore: "Souverain suprême des dragons et emblème du Centre impérial. Couronné de bois d'or à cinq griffes et suivi de la Perle Enflammée (龙珠), il règne au-dessus des cieux.",
    palette: {
      outline: '#241409',
      primary: '#f4c038',
      secondary: '#b36b0e',
      highlight: '#ffe88a',
      belly: '#fff5c9',
      crest: '#fff9e2',
      maneAccent: '#d43d2a',
      eye: '#c83e2b',
      glow: '#ffe680'
    }
  }
];

export function getDragonTierByPoints(points) {
  if (points >= 100) return DRAGON_TIERS[5];
  if (points >= 85) return DRAGON_TIERS[4];
  if (points >= 60) return DRAGON_TIERS[3];
  if (points >= 30) return DRAGON_TIERS[2];
  if (points >= 10) return DRAGON_TIERS[1];
  return DRAGON_TIERS[0];
}

export function getDragonTierById(id) {
  return DRAGON_TIERS.find((t) => t.id === id) || DRAGON_TIERS[0];
}

// Integer pixel rect
function px(ctx, x, y, w, h, color, unit = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x) * unit,
    Math.round(y) * unit,
    Math.max(1, Math.round(w)) * unit,
    Math.max(1, Math.round(h)) * unit
  );
}

// Integer pixel filled circle / ellipse for smooth organic pixel silhouettes
function disc(ctx, cx, cy, rx, ry, color, unit = 1) {
  ctx.fillStyle = color;
  const irx = Math.max(0, Math.round(rx));
  const iry = Math.max(0, Math.round(ry));
  const icx = Math.round(cx);
  const icy = Math.round(cy);

  if (irx === 0 && iry === 0) {
    ctx.fillRect(icx * unit, icy * unit, unit, unit);
    return;
  }
  for (let dy = -iry; dy <= iry; dy++) {
    const ny = iry === 0 ? 0 : dy / (iry + 0.35);
    const span = Math.round(irx * Math.sqrt(Math.max(0, 1 - ny * ny)));
    ctx.fillRect((icx - span) * unit, (icy + dy) * unit, (span * 2 + 1) * unit, unit);
  }
}

// Draw a 1px pixel line between two points using Bresenham steps
function linePx(ctx, x0, y0, x1, y1, color, unit = 1) {
  ctx.fillStyle = color;
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    ctx.fillRect(ix0 * unit, iy0 * unit, unit, unit);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

const SPECS = {
  jiaolong: {
    len: 36,
    samples: 22,
    rMax: 2.0,
    rMin: 0.7,
    amp: 2.6,
    freq: 0.22,
    speed: 4.8,
    headScale: 0,
    claws: 0,
    horns: 'none'
  },
  fucanglong: {
    len: 44,
    samples: 26,
    rMax: 2.5,
    rMin: 0.8,
    amp: 3.1,
    freq: 0.2,
    speed: 4.6,
    headScale: 1,
    claws: 3,
    horns: 'short'
  },
  qinglong: {
    len: 54,
    samples: 32,
    rMax: 2.9,
    rMin: 0.9,
    amp: 3.7,
    freq: 0.17,
    speed: 4.4,
    headScale: 2,
    claws: 4,
    horns: 'antler'
  },
  yinglong: {
    len: 60,
    samples: 36,
    rMax: 3.2,
    rMin: 1.0,
    amp: 3.9,
    freq: 0.16,
    speed: 4.2,
    headScale: 2,
    claws: 4,
    horns: 'gilded'
  },
  huanglong: {
    len: 66,
    samples: 40,
    rMax: 3.5,
    rMin: 1.0,
    amp: 4.3,
    freq: 0.15,
    speed: 4.0,
    headScale: 3,
    claws: 5,
    horns: 'imperial'
  }
};

/**
 * Draw a finely detailed mythological Chinese dragon or koi carp on an integer pixel grid.
 */
export function drawDragon(ctx, cx, cy, tierId, time = 0, options = {}) {
  const tier = getDragonTierById(tierId);
  const unit = options.unit || 1;
  const dir = options.direction || 1;
  const p = tier.palette;
  const bob = Math.sin(time * 2.8) * 1.3;

  if (tier.id === 'liyu') {
    drawCarp(ctx, cx, cy + bob, p, time, dir, unit);
    return;
  }

  const spec = SPECS[tier.id] || SPECS.fucanglong;
  // Center the dragon+head+pearl composition cleanly around cx
  const offsetCenter = tier.id === 'huanglong' ? 8 : 10;
  const headX = cx + dir * (spec.len * 0.34 + (spec.headScale >= 2 ? 2 : 0)) - dir * (offsetCenter * 0.15);
  const headY = cy + bob - 1;

  // Auspicious clouds behind Huanglong
  if (tier.id === 'huanglong') {
    drawAuspiciousClouds(ctx, cx, cy + bob, time, unit);
  }

  // Sample continuous spine curve from neck to tail tip
  const spine = [];
  for (let i = 0; i < spec.samples; i++) {
    const t = i / (spec.samples - 1);
    const dist = 2 + t * spec.len;
    // Taper gently at neck, swell smoothly in mid-body, taper gracefully to fine tail
    const swell = Math.sin(t * Math.PI) * 0.35;
    const r = spec.rMax * (1 - t * 0.78) + swell * 0.6;
    const wave = Math.sin(time * spec.speed - dist * spec.freq) * spec.amp * (0.3 + t * 0.85);
    const arch = Math.sin(t * Math.PI * 1.15) * -2.2 + t * 2.0;
    spine.push({
      x: headX - dir * dist,
      y: headY + 1.5 + wave + arch,
      r: Math.max(spec.rMin, r),
      t,
      i
    });
  }

  const frontIdx = Math.floor(spec.samples * 0.24);
  const backIdx = Math.floor(spec.samples * 0.64);
  const wingIdx = Math.floor(spec.samples * 0.28);
  const tailTip = spine[spine.length - 1];
  const tailPrev = spine[spine.length - 3];

  // 1. Far feathered wing behind body (Yinglong)
  if (tier.id === 'yinglong') {
    const ws = spine[wingIdx];
    const flap = Math.sin(time * 6.2) * 3.8;
    drawFeatheredWing(ctx, ws.x - dir * 1, ws.y - 1, dir, flap - 2.2, p, unit, true);
  }

  // 2. Tail plume outline + fill
  drawTailPlume(ctx, tailTip, tailPrev, dir, p, time, tier.id, unit);

  // 3. PASS 1: Continuous 1px dark silhouette outline around spine & limbs
  for (let i = spine.length - 1; i >= 0; i--) {
    const s = spine[i];
    disc(ctx, s.x, s.y, s.r + 1, s.r + 1, p.outline, unit);
  }
  if (spec.claws > 0) {
    drawLimb(ctx, spine[frontIdx], dir, spec.claws, p, unit, true, true);
    drawLimb(ctx, spine[backIdx], dir, spec.claws, p, unit, false, true);
  }

  // 4. PASS 2: Shaded dragon body, dorsal ridge, belly scales, and scale highlights
  for (let i = spine.length - 1; i >= 0; i--) {
    const s = spine[i];
    const ir = Math.max(1, Math.round(s.r));
    // Lower shadow / main fill
    disc(ctx, s.x, s.y, ir, ir, p.secondary, unit);
    // Upper lit scale mass
    disc(ctx, s.x, s.y - 0.5, Math.max(0.8, ir - 0.3), Math.max(0.6, ir - 0.6), p.primary, unit);

    // Ventral belly band on underside
    if (s.r >= 1.5) {
      px(ctx, s.x - 1, s.y + Math.max(1, ir - 1), 2, 1, i % 3 === 0 ? p.secondary : p.belly, unit);
    }

    // Subtle scale glints along upper flank
    if (i % 4 === 1 && s.r >= 1.8) {
      px(ctx, s.x, s.y - Math.max(1, ir - 1), 1, 1, p.highlight, unit);
    }

    // Continuous serrated dorsal crest fins
    if (i % 2 === 0 && i < spine.length - 2) {
      const crestH = s.r >= 2.6 ? 2 : 1;
      px(ctx, s.x, s.y - ir - crestH, 1, crestH, p.crest, unit);
    }
  }

  // 5. Articulated limbs & claws (in front of body shadow)
  if (spec.claws > 0) {
    drawLimb(ctx, spine[frontIdx], dir, spec.claws, p, unit, true, false);
    drawLimb(ctx, spine[backIdx], dir, spec.claws, p, unit, false, false);
  }

  // 6. Near feathered wing overlapping shoulder (Yinglong)
  if (tier.id === 'yinglong') {
    const ws = spine[wingIdx];
    const flap = Math.sin(time * 6.2) * 3.8;
    drawFeatheredWing(ctx, ws.x + dir * 1, ws.y, dir, flap, p, unit, false);
  }

  // 7. Finely sculpted Dragon Head (outline, muzzle, jaw, eye, mane, antlers, whiskers)
  drawDragonHead(ctx, headX, headY, tier, spec, dir, time, unit);

  // 8. Tier signature aura / treasures
  if (tier.id === 'huanglong') {
    const pxPos = headX + dir * 16;
    const pyPos = headY - 2 + Math.sin(time * 4.2) * 2.2;
    drawFlamingPearl(ctx, pxPos, pyPos, time, unit);
  } else if (tier.id === 'fucanglong') {
    const gx = headX + dir * 11;
    const gy = headY + 3 + Math.sin(time * 3.8) * 1.4;
    px(ctx, gx - 1, gy - 2, 3, 4, p.outline, unit);
    px(ctx, gx, gy - 2, 1, 4, '#24a86e', unit);
    px(ctx, gx - 1, gy - 1, 3, 2, '#62f2a6', unit);
    px(ctx, gx, gy - 1, 1, 1, '#ffffff', unit);
  } else if (tier.id === 'qinglong') {
    const s1 = Math.round(Math.sin(time * 6.5) * 2.5);
    px(ctx, headX - dir * 14, headY - 7 + s1, 1, 2, '#9ceeff', unit);
    px(ctx, headX - dir * 24, headY + 5 - s1, 2, 1, '#ffffff', unit);
    px(ctx, headX - dir * 32, headY - 4 + s1, 1, 1, '#9ceeff', unit);
  } else if (tier.id === 'yinglong') {
    const e1 = Math.round(Math.sin(time * 7) * 2);
    px(ctx, headX - dir * 18, headY - 9 - e1, 1, 1, '#ffcf6e', unit);
    px(ctx, headX - dir * 28, headY + 6 + e1, 1, 1, '#ff7b47', unit);
  } else if (tier.id === 'jiaolong') {
    const d1 = Math.round(Math.sin(time * 5) * 2);
    px(ctx, headX + dir * 9, headY - 3 + d1, 1, 1, '#a6fff0', unit);
    px(ctx, headX - dir * 16, headY + 4 - d1, 1, 1, '#a6fff0', unit);
  }
}

function drawDragonHead(ctx, hx, hy, tier, spec, dir, time, unit) {
  const p = tier.palette;
  const big = spec.headScale >= 2;
  const xl = spec.headScale === 3;

  const snoutReach = xl ? 8 : big ? 7 : 6;
  const craniumW = xl ? 5 : big ? 4 : 3;

  // Outline pass for head silhouette
  disc(ctx, hx, hy, craniumW, craniumW - 0.5, p.outline, unit);
  // Elongated upper snout + upturned nose tip
  px(ctx, dir > 0 ? hx + 1 : hx - snoutReach, hy - 2, snoutReach, 3, p.outline, unit);
  px(ctx, dir > 0 ? hx + snoutReach - 1 : hx - snoutReach, hy - 3, 2, 2, p.outline, unit);
  // Lower jaw
  px(ctx, dir > 0 ? hx + 1 : hx - snoutReach + 1, hy + 1, snoutReach - 1, 2, p.outline, unit);

  // Fill cranium & snout
  disc(ctx, hx, hy, Math.max(2, craniumW - 1), Math.max(1.5, craniumW - 1.5), p.primary, unit);
  px(ctx, dir > 0 ? hx + 1 : hx - snoutReach + 1, hy - 1, snoutReach - 1, 2, p.primary, unit);
  // Snout ridge highlight
  px(ctx, dir > 0 ? hx + 2 : hx - snoutReach + 1, hy - 1, snoutReach - 2, 1, p.highlight, unit);
  // Upturned dragon nose tip
  px(ctx, dir > 0 ? hx + snoutReach - 1 : hx - snoutReach + 1, hy - 2, 1, 1, p.highlight, unit);
  // Lower jaw fill (belly color)
  px(ctx, dir > 0 ? hx + 1 : hx - snoutReach + 2, hy + 1, snoutReach - 2, 1, p.belly, unit);

  // Fierce eye + brow ridge
  const eyeX = hx + dir * 1;
  px(ctx, eyeX, hy - 2, 2, 1, p.crest, unit);
  px(ctx, eyeX, hy - 1, 1, 1, p.eye, unit);

  // Swept-back layered mane behind skull
  const maneColor = p.maneAccent || p.crest;
  if (spec.headScale >= 1) {
    px(ctx, hx - dir * 3, hy - 3, 2, 2, p.outline, unit);
    px(ctx, hx - dir * 4, hy - 2, 2, 3, p.crest, unit);
    px(ctx, hx - dir * 5, hy - 1, 2, 2, maneColor, unit);
    if (big) {
      px(ctx, hx - dir * 6, hy - 3, 2, 2, p.crest, unit);
      px(ctx, hx - dir * 7, hy - 2, 2, 1, p.highlight, unit);
    }
  }

  // Branching antlers (none on Jiaolong)
  if (spec.horns === 'short') {
    linePx(ctx, hx - dir * 1, hy - 3, hx - dir * 3, hy - 5, p.outline, unit);
    linePx(ctx, hx - dir * 1, hy - 3, hx - dir * 2, hy - 5, p.crest, unit);
  } else if (spec.horns === 'antler' || spec.horns === 'gilded' || spec.horns === 'imperial') {
    const reach = spec.horns === 'imperial' ? 7 : 5;
    // Main antler beam swept gracefully back
    linePx(ctx, hx - dir * 1, hy - 3, hx - dir * (reach + 1), hy - (reach + 2), p.outline, unit);
    linePx(ctx, hx - dir * 1, hy - 3, hx - dir * reach, hy - (reach + 1), p.crest, unit);
    // Forward prong tine
    linePx(ctx, hx - dir * 2, hy - 5, hx - dir * 1, hy - 7, p.crest, unit);
    if (spec.horns === 'imperial') {
      linePx(ctx, hx - dir * 4, hy - 6, hx - dir * 3, hy - 9, p.highlight, unit);
    }
  }

  // Flowing double dragon whiskers (龙须)
  const tipX = dir > 0 ? hx + snoutReach - 1 : hx - snoutReach + 1;
  const wWave1 = Math.sin(time * 5.8) * 1.4;
  const wWave2 = Math.cos(time * 5.2) * 1.2;
  // Upper whisker curving up & forward/back
  linePx(ctx, tipX, hy - 2, tipX + dir * 4, hy - 4 + wWave1, p.crest, unit);
  linePx(ctx, tipX + dir * 4, hy - 4 + wWave1, tipX + dir * 6, hy - 2 + wWave2, p.highlight, unit);
  // Lower whisker trailing gracefully
  if (spec.headScale >= 1) {
    linePx(ctx, tipX, hy + 1, tipX + dir * 3, hy + 3 + wWave2, p.crest, unit);
  }
}

function drawLimb(ctx, seg, dir, clawCount, p, unit, isFront, isOutline) {
  const sx = seg.x;
  const sy = seg.y + Math.round(seg.r * 0.6);
  const elbowX = sx - dir * 2;
  const elbowY = sy + 2;
  const pawX = elbowX + dir * 2;
  const pawY = elbowY + 2;

  if (isOutline) {
    linePx(ctx, sx, sy, elbowX, elbowY, p.outline, unit);
    linePx(ctx, elbowX, elbowY, pawX, pawY, p.outline, unit);
    disc(ctx, pawX, pawY, 1.5, 1.2, p.outline, unit);
    return;
  }

  linePx(ctx, sx, sy, elbowX, elbowY, p.secondary, unit);
  linePx(ctx, elbowX, elbowY, pawX, pawY, p.primary, unit);
  // Fanned claws (1px sharp pixel tips)
  const clawColor = p.crest;
  px(ctx, pawX + dir * 1, pawY, 1, 1, clawColor, unit);
  px(ctx, pawX, pawY + 1, 1, 1, clawColor, unit);
  px(ctx, pawX - dir * 1, pawY + 1, 1, 1, clawColor, unit);
  if (clawCount >= 4) {
    px(ctx, pawX + dir * 2, pawY + 1, 1, 1, clawColor, unit);
  }
  if (clawCount >= 5) {
    px(ctx, pawX - dir * 2, pawY, 1, 1, clawColor, unit);
  }
}

function drawTailPlume(ctx, tip, prev, dir, p, time, tierId, unit) {
  const wave = Math.sin(time * 5.8 - 4.0) * 1.8;
  const tx = tip.x;
  const ty = tip.y;

  // Outline & layered sweeping flame/fin plume
  const plumeLen = tierId === 'huanglong' ? 8 : tierId === 'yinglong' || tierId === 'qinglong' ? 7 : 5;
  linePx(ctx, tx, ty, tx - dir * plumeLen, ty - 3 + wave, p.outline, unit);
  linePx(ctx, tx, ty, tx - dir * (plumeLen + 1), ty + wave * 0.5, p.outline, unit);
  linePx(ctx, tx, ty, tx - dir * (plumeLen - 1), ty + 2 + wave, p.outline, unit);

  linePx(ctx, tx, ty, tx - dir * (plumeLen - 1), ty - 2 + wave, p.crest, unit);
  linePx(ctx, tx, ty, tx - dir * plumeLen, ty + wave * 0.5, p.primary, unit);
  linePx(ctx, tx, ty, tx - dir * (plumeLen - 2), ty + 2 + wave, p.glow, unit);
}

function drawFeatheredWing(ctx, wx, wy, dir, flap, p, unit, isBack) {
  const tipX = wx - dir * (isBack ? 12 : 15);
  const tipY = wy - (isBack ? 11 : 13) + flap;
  const midX = wx - dir * (isBack ? 6 : 7);
  const midY = wy - (isBack ? 8 : 10) + flap * 0.65;

  const mainCol = isBack ? p.wingShade : p.wingMain;
  const trimCol = isBack ? p.primary : p.wingTrim;

  // Feathered wing silhouette constructed from overlapping feather ribs
  const featherCount = isBack ? 4 : 5;
  for (let f = 0; f < featherCount; f++) {
    const t = f / (featherCount - 1);
    const fx = wx - dir * (3 + t * (isBack ? 9 : 12));
    const fy = wy - (4 + Math.sin(t * Math.PI * 0.7) * (isBack ? 7 : 9)) + flap * (0.4 + t * 0.6);
    const baseTailX = wx - dir * (2 + t * 5);
    const baseTailY = wy - 1 + t * 2;
    linePx(ctx, baseTailX, baseTailY, fx, fy, p.outline, unit);
  }
  for (let f = 0; f < featherCount; f++) {
    const t = f / (featherCount - 1);
    const fx = wx - dir * (3 + t * (isBack ? 9 : 12));
    const fy = wy - (4 + Math.sin(t * Math.PI * 0.7) * (isBack ? 7 : 9)) + flap * (0.4 + t * 0.6);
    const baseTailX = wx - dir * (2 + t * 5);
    const baseTailY = wy - 1 + t * 2;
    linePx(ctx, baseTailX, baseTailY, fx, fy, mainCol, unit);
    px(ctx, fx, fy, 1, 1, trimCol, unit);
  }
  // Leading wing bone arm
  linePx(ctx, wx, wy, midX, midY, p.outline, unit);
  linePx(ctx, midX, midY, tipX, tipY, p.outline, unit);
  linePx(ctx, wx, wy - 1, midX, midY - 1, trimCol, unit);
  linePx(ctx, midX, midY - 1, tipX, tipY - 1, trimCol, unit);
}

function drawFlamingPearl(ctx, pxPos, pyPos, time, unit) {
  const f1 = Math.round(Math.sin(time * 9) * 1.2);
  // Subtle flame licks around pearl
  px(ctx, pxPos - 1 + f1, pyPos - 5, 2, 2, '#ff682b', unit);
  px(ctx, pxPos + f1, pyPos - 6, 1, 1, '#ffd95e', unit);
  px(ctx, pxPos - 4, pyPos - 1, 1, 2, '#ff682b', unit);
  px(ctx, pxPos + 3, pyPos - 2, 1, 2, '#ff9f40', unit);

  // Outlined luminous pearl
  disc(ctx, pxPos, pyPos, 3, 3, '#38120c', unit);
  disc(ctx, pxPos, pyPos, 2.2, 2.2, '#f25c22', unit);
  disc(ctx, pxPos, pyPos, 1.5, 1.5, '#ffe066', unit);
  px(ctx, pxPos - 1, pyPos - 1, 1, 1, '#ffffff', unit);
}

function drawAuspiciousClouds(ctx, cx, cy, time, unit) {
  const drift = Math.sin(time * 1.8) * 2.5;
  const cShadow = '#d9b56c';
  const cMid = '#f5dfb0';
  const cLight = '#fff7e0';

  // Trailing swirl cloud left
  disc(ctx, cx - 22 + drift, cy + 5, 4, 1.6, cShadow, unit);
  disc(ctx, cx - 20 + drift, cy + 4, 3, 1.4, cLight, unit);
  px(ctx, cx - 26 + drift, cy + 5, 3, 1, cMid, unit);

  // Upper halo auspicious cloud
  disc(ctx, cx - 4 - drift * 0.7, cy - 11, 5, 1.5, cShadow, unit);
  disc(ctx, cx - 3 - drift * 0.7, cy - 12, 3.5, 1.2, cLight, unit);
}

function drawCarp(ctx, cx, cy, p, time, dir, unit) {
  const tailFlip = Math.sin(time * 7.2) * 1.6;
  // Sleek koi profile (~22px long)
  const bodyPts = [
    { x: cx + dir * 5, y: cy, r: 2.1 },
    { x: cx + dir * 2, y: cy - 0.5, r: 3.0 },
    { x: cx - dir * 1, y: cy - 0.3, r: 2.8 },
    { x: cx - dir * 4, y: cy + 0.3, r: 2.0 },
    { x: cx - dir * 6, y: cy + 0.6, r: 1.2 }
  ];

  // Tail fin outline & fill
  linePx(ctx, cx - dir * 6, cy + 1, cx - dir * 11, cy - 3 + tailFlip, p.outline, unit);
  linePx(ctx, cx - dir * 6, cy + 1, cx - dir * 10, cy + 3 - tailFlip, p.outline, unit);
  linePx(ctx, cx - dir * 6, cy + 1, cx - dir * 10, cy - 2 + tailFlip, p.highlight, unit);
  linePx(ctx, cx - dir * 6, cy + 1, cx - dir * 9, cy + 2 - tailFlip, p.primary, unit);

  // Outline pass
  for (const pt of bodyPts) {
    disc(ctx, pt.x, pt.y, pt.r + 1, pt.r + 1, p.outline, unit);
  }
  // Dorsal fin
  px(ctx, cx - dir * 2, cy - 5, 4, 2, p.outline, unit);
  px(ctx, cx - dir * 1, cy - 4, 3, 1, p.highlight, unit);

  // Body fill & calico markings
  for (const pt of bodyPts) {
    disc(ctx, pt.x, pt.y, pt.r, pt.r, p.primary, unit);
  }
  // White koi belly & flank patch
  px(ctx, cx - dir * 2, cy + 1, 6, 2, p.belly, unit);
  px(ctx, cx - dir * 1, cy - 2, 2, 2, p.belly, unit);
  px(ctx, cx + dir * 1, cy - 2, 2, 1, p.crest, unit);
  // Pectoral fin
  px(ctx, cx + dir * 2, cy + 2, 2, 2, p.highlight, unit);
  // Eye + tiny barbel
  px(ctx, cx + dir * 5, cy - 1, 1, 1, p.eye, unit);
  px(ctx, cx + dir * 7, cy + 1, 1, 1, p.highlight, unit);
}

/**
 * Render an animated fine-pixel preview of a dragon onto a dedicated mini-canvas.
 */
export function renderDragonPreview(canvas, tierId, time = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;

  const tier = getDragonTierById(tierId);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#10182b');
  grad.addColorStop(1, '#1f2e4f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Render on crisp 2x2 pixel grid (~130x68 logical px on 260x136 canvas)
  const unit = 2;
  const vw = Math.floor(w / unit);
  const vh = Math.floor(h / unit);

  ctx.fillStyle = 'rgba(255, 246, 210, 0.45)';
  ctx.fillRect(8 * unit, 7 * unit, unit, unit);
  ctx.fillRect((vw - 11) * unit, 10 * unit, unit, unit);
  ctx.fillRect(18 * unit, (vh - 9) * unit, unit, unit);
  ctx.fillRect((vw - 20) * unit, 6 * unit, unit, unit);

  ctx.fillStyle = tier.palette.glow;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(0, h - 18, w, 18);
  ctx.globalAlpha = 1;

  drawDragon(ctx, Math.round(vw * 0.50), Math.round(vh * 0.55), tierId, time, {
    unit,
    direction: 1
  });
}
