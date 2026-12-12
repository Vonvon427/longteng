// 6 mythological Chinese dragon rarity tiers + pixel-art integer-grid renderer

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
      primary: '#ef6838',
      secondary: '#b83c18',
      belly: '#fff1d6',
      crest: '#26212c',
      eye: '#131b2e',
      glow: '#ff9d6e'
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
    lore: "Jeune dragon aquatique sans cornes caché dans les rivières et les brumes. Agile, il marque le début de l'ascension.",
    palette: {
      primary: '#2da392',
      secondary: '#17665e',
      belly: '#a8f0dc',
      crest: '#124542',
      eye: '#fff4b8',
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
      primary: '#2c9354',
      secondary: '#195c34',
      belly: '#d99e46',
      crest: '#f0c45d',
      eye: '#fff5b0',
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
    lore: "L'un des Quatre Gardiens cardinaux (四象). Maître du printemps, des vents d'est et de la pluie bienfaisante, il porte une crinière de nuages.",
    palette: {
      primary: '#2694e8',
      secondary: '#15599e',
      belly: '#9ee8ff',
      crest: '#f2faff',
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
      primary: '#d43728',
      secondary: '#8c1b14',
      belly: '#f7c972',
      crest: '#ffe594',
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
    lore: "Souverain suprême des dragons et emblème du Centre impérial. Couronné de bois d'or et suivi de la Perle Enflammée (龙珠), il règne au-dessus des cieux.",
    palette: {
      primary: '#f4c542',
      secondary: '#bd740e',
      belly: '#fff4c2',
      crest: '#fff8db',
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

// Helper to draw integer pixel blocks cleanly
function px(ctx, x, y, w, h, color, unit = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x) * unit,
    Math.round(y) * unit,
    Math.max(1, Math.round(w)) * unit,
    Math.max(1, Math.round(h)) * unit
  );
}

/**
 * Draw a mythological Chinese dragon or koi carp on an integer pixel grid.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx - Center X in virtual pixels (before unit scaling)
 * @param {number} cy - Center Y in virtual pixels (before unit scaling)
 * @param {string} tierId
 * @param {number} time - Elapsed seconds
 * @param {{ unit?: number, direction?: 1 | -1, compact?: boolean }} options
 */
export function drawDragon(ctx, cx, cy, tierId, time = 0, options = {}) {
  const tier = getDragonTierById(tierId);
  const unit = options.unit || 1;
  const dir = options.direction || 1; // 1 = facing right
  const p = tier.palette;
  const bob = Math.round(Math.sin(time * 3.2) * 1.5);

  if (tier.id === 'liyu') {
    drawCarp(ctx, cx, cy + bob, p, time, dir, unit);
    return;
  }

  const segCounts = {
    jiaolong: 6,
    fucanglong: 8,
    qinglong: 10,
    yinglong: 12,
    huanglong: 14
  };
  const segRadii = {
    jiaolong: [3, 3, 2, 2, 2, 1],
    fucanglong: [4, 4, 3, 3, 3, 2, 2, 1],
    qinglong: [5, 5, 4, 4, 4, 3, 3, 2, 2, 1],
    yinglong: [6, 6, 5, 5, 5, 4, 4, 3, 3, 2, 2, 1],
    huanglong: [7, 7, 6, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1]
  };

  const count = segCounts[tier.id] || 8;
  const radii = segRadii[tier.id] || [4, 4, 3, 3, 2, 2, 1, 1];
  const spacing = tier.id === 'huanglong' ? 3.9 : tier.id === 'yinglong' ? 3.6 : 3.2;

  const headX = Math.round(cx + dir * (count * spacing * 0.34));
  const headY = Math.round(cy + bob - 2);

  // Subtle aura behind Huanglong & Yinglong
  if (tier.id === 'huanglong') {
    drawAuspiciousClouds(ctx, cx, cy + bob, time, unit);
  }

  // Compute segment positions trailing behind head
  const segments = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const wave = Math.sin(time * 5.2 - i * 0.65) * (2.5 + t * 2.5);
    const sx = Math.round(headX - dir * (i + 1) * spacing);
    const sy = Math.round(headY + 2 + wave + t * 1.5);
    segments.push({ x: sx, y: sy, r: radii[i] || 2, idx: i });
  }

  // Draw tail fan at last segment
  const tail = segments[segments.length - 1];
  const tailWave = Math.round(Math.sin(time * 6 - count * 0.6) * 2);
  px(ctx, tail.x - dir * 3, tail.y - 2 + tailWave, 3, 2, p.crest, unit);
  px(ctx, tail.x - dir * 4, tail.y + 1 + tailWave, 4, 2, p.secondary, unit);
  if (tier.id === 'huanglong' || tier.id === 'yinglong' || tier.id === 'qinglong') {
    px(ctx, tail.x - dir * 6, tail.y - 3 + tailWave, 3, 1, p.glow, unit);
  }

  // Draw far wing behind body for Yinglong
  if (tier.id === 'yinglong') {
    const mid = segments[2];
    const flap = Math.round(Math.sin(time * 6.5) * 4);
    drawPixelWing(ctx, mid.x - dir * 2, mid.y - 2, dir, flap - 2, p.secondary, p.crest, unit, true);
  }

  // Draw body segments back-to-front
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i];
    const r = s.r;
    // Outer spine/shadow
    px(ctx, s.x - r, s.y - r, r * 2, r * 2, p.secondary, unit);
    // Main scale fill
    px(ctx, s.x - r + 1, s.y - r + 1, Math.max(1, r * 2 - 1), Math.max(1, r * 2 - 2), p.primary, unit);
    // Belly stripe
    px(ctx, s.x - r + 1, s.y + Math.max(0, r - 2), Math.max(1, r * 2 - 2), Math.max(1, Math.floor(r * 0.7)), p.belly, unit);
    // Dorsal spine ridge every 2 segments
    if (i % 2 === 0) {
      px(ctx, s.x - 1, s.y - r - 1, 2, 1, p.crest, unit);
    }

    // Claws on selected segments for Fucanglong+
    if (tier.id !== 'jiaolong' && (i === 1 || i === Math.floor(count * 0.6))) {
      const footY = s.y + r;
      px(ctx, s.x - 1, footY, 2, 2, p.secondary, unit);
      px(ctx, s.x - 2, footY + 2, 4, 1, p.crest, unit);
      if (tier.id === 'huanglong') {
        // 5-clawed imperial silhouette accent
        px(ctx, s.x - 3, footY + 3, 1, 1, p.crest, unit);
        px(ctx, s.x, footY + 3, 1, 1, p.crest, unit);
        px(ctx, s.x + 2, footY + 3, 1, 1, p.crest, unit);
      }
    }
  }

  // Draw near wing over body for Yinglong
  if (tier.id === 'yinglong') {
    const mid = segments[2];
    const flap = Math.round(Math.sin(time * 6.5) * 4);
    drawPixelWing(ctx, mid.x, mid.y - 1, dir, flap, p.primary, p.crest, unit, false);
  }

  // Draw head
  drawDragonHead(ctx, headX, headY, tier, dir, time, unit);

  // Orbiting Flaming Pearl (龙珠) in front of Huanglong (and subtle jade gem for Fucanglong)
  if (tier.id === 'huanglong') {
    const pearlX = Math.round(headX + dir * 13);
    const pearlY = Math.round(headY - 2 + Math.sin(time * 4.5) * 2.5);
    px(ctx, pearlX - 3, pearlY - 3, 6, 6, '#e04f26', unit);
    px(ctx, pearlX - 2, pearlY - 2, 4, 4, '#ffd859', unit);
    px(ctx, pearlX - 1, pearlY - 1, 2, 2, '#ffffff', unit);
    // Flame wisps
    const fOff = Math.round(Math.sin(time * 9) * 1);
    px(ctx, pearlX - 1 + fOff, pearlY - 5, 2, 2, '#ff7338', unit);
  } else if (tier.id === 'fucanglong') {
    const gemX = Math.round(headX + dir * 9);
    const gemY = Math.round(headY + 3 + Math.sin(time * 4) * 1.5);
    px(ctx, gemX - 1, gemY - 2, 3, 4, '#6cf2a8', unit);
    px(ctx, gemX, gemY - 1, 1, 2, '#ffffff', unit);
  } else if (tier.id === 'qinglong') {
    // Rain / lightning sparks
    const s1 = Math.round(Math.sin(time * 7) * 3);
    px(ctx, headX - dir * 10, headY - 7 + s1, 1, 2, '#9ceeff', unit);
    px(ctx, headX - dir * 18, headY + 6 - s1, 2, 1, '#9ceeff', unit);
  }
}

function drawDragonHead(ctx, hx, hy, tier, dir, time, unit) {
  const p = tier.palette;
  const big = tier.id === 'huanglong' || tier.id === 'yinglong';
  const med = tier.id === 'qinglong' || tier.id === 'fucanglong';

  // Head base block
  const hw = big ? 8 : med ? 7 : 6;
  const hh = big ? 6 : 5;
  px(ctx, hx - hw / 2, hy - hh / 2, hw, hh, p.primary, unit);
  // Snout extending forward
  const snoutLen = big ? 5 : 4;
  px(ctx, dir > 0 ? hx + hw / 2 - 1 : hx - hw / 2 - snoutLen + 1, hy - 1, snoutLen, 3, p.primary, unit);
  px(ctx, dir > 0 ? hx + hw / 2 : hx - hw / 2 - snoutLen + 1, hy + 2, snoutLen - 1, 1, p.belly, unit);

  // Brow & Eye
  const eyeX = dir > 0 ? hx + 1 : hx - 2;
  px(ctx, eyeX, hy - 2, 2, 1, p.secondary, unit);
  px(ctx, eyeX, hy - 1, 1, 1, p.eye, unit);

  // Flowing whiskers
  const wWave = Math.round(Math.sin(time * 7) * 1);
  const snoutTip = dir > 0 ? hx + hw / 2 + snoutLen - 1 : hx - hw / 2 - snoutLen + 1;
  px(ctx, snoutTip, hy - 1, dir * 3, 1, p.crest, unit);
  px(ctx, snoutTip + dir * 2, hy - 2 + wWave, dir * 2, 1, p.crest, unit);

  // Flowing mane behind head
  if (med || big) {
    px(ctx, hx - dir * (hw / 2 + 1), hy - 3, 3, 4, p.crest, unit);
    px(ctx, hx - dir * (hw / 2 + 3), hy - 2, 2, 2, p.glow, unit);
  }

  // Horns (none for Jiaolong!)
  if (tier.id === 'fucanglong') {
    px(ctx, hx - dir * 1, hy - hh / 2 - 2, 2, 2, p.crest, unit);
  } else if (tier.id === 'qinglong') {
    px(ctx, hx - dir * 2, hy - hh / 2 - 4, 2, 4, p.crest, unit);
    px(ctx, hx - dir * 4, hy - hh / 2 - 5, 2, 2, p.crest, unit);
  } else if (tier.id === 'yinglong') {
    px(ctx, hx - dir * 2, hy - hh / 2 - 5, 2, 5, p.crest, unit);
    px(ctx, hx - dir * 5, hy - hh / 2 - 6, 3, 2, p.crest, unit);
  } else if (tier.id === 'huanglong') {
    px(ctx, hx - dir * 2, hy - hh / 2 - 6, 2, 6, p.crest, unit);
    px(ctx, hx - dir * 5, hy - hh / 2 - 7, 3, 2, p.crest, unit);
    px(ctx, hx - dir * 1, hy - hh / 2 - 8, 2, 2, '#ffffff', unit);
  }
}

function drawPixelWing(ctx, wx, wy, dir, flap, mainColor, trimColor, unit, isBack) {
  const tipY = wy - 10 + flap;
  const span = isBack ? 10 : 13;
  // Wing arm
  for (let i = 0; i < span; i++) {
    const t = i / span;
    const x = Math.round(wx - dir * i);
    const y = Math.round(wy - (wy - tipY) * Math.sin(t * Math.PI * 0.75));
    const h = Math.max(2, Math.round((1 - t * 0.65) * 7));
    px(ctx, x, y, 2, h, mainColor, unit);
    if (i % 3 === 0 || i === span - 1) {
      px(ctx, x, y - 1, 2, 1, trimColor, unit);
    }
  }
}

function drawAuspiciousClouds(ctx, cx, cy, time, unit) {
  const drift = Math.round(Math.sin(time * 2.2) * 3);
  const c1 = '#fff4cc';
  const c2 = '#f0d284';
  // Left trailing cloud
  px(ctx, cx - 26 + drift, cy + 5, 10, 3, c2, unit);
  px(ctx, cx - 24 + drift, cy + 3, 6, 3, c1, unit);
  // Upper halo cloud
  px(ctx, cx - 6 - drift, cy - 15, 12, 3, c2, unit);
  px(ctx, cx - 4 - drift, cy - 17, 8, 2, c1, unit);
}

function drawCarp(ctx, cx, cy, p, time, dir, unit) {
  const tailFlip = Math.round(Math.sin(time * 8) * 1.5);
  // Body
  px(ctx, cx - 5, cy - 3, 10, 6, p.primary, unit);
  px(ctx, cx - 3, cy - 4, 6, 1, p.secondary, unit);
  px(ctx, cx - 3, cy + 2, 6, 2, p.belly, unit);
  // Mottled koi spots
  px(ctx, cx - 2, cy - 2, 3, 2, p.crest, unit);
  px(ctx, cx + 1, cy - 1, 2, 2, '#ffffff', unit);
  // Dorsal fin
  px(ctx, cx - 2, cy - 5, 4, 2, p.secondary, unit);
  // Tail fin
  px(ctx, cx - dir * 7, cy - 2 + tailFlip, 3, 2, p.secondary, unit);
  px(ctx, cx - dir * 8, cy + 1 - tailFlip, 3, 2, p.primary, unit);
  // Eye
  px(ctx, cx + dir * 3, cy - 1, 1, 1, p.eye, unit);
}

/**
 * Render an animated or static preview of a dragon onto a dedicated mini-canvas
 * (used in Home emblem, Reveal card, Summary card, and Bestiaire).
 */
export function renderDragonPreview(canvas, tierId, time = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;

  const tier = getDragonTierById(tierId);
  // Deep ink sky backdrop with subtle horizon glow matching tier
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#10182b');
  grad.addColorStop(1, '#1f2d4d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle stars on preview
  const unit = 2;
  const vw = Math.floor(w / unit);
  const vh = Math.floor(h / unit);

  ctx.fillStyle = 'rgba(255, 246, 210, 0.45)';
  ctx.fillRect(6 * unit, 6 * unit, unit, unit);
  ctx.fillRect((vw - 9) * unit, 9 * unit, unit, unit);
  ctx.fillRect(14 * unit, (vh - 8) * unit, unit, unit);
  ctx.fillRect((vw - 16) * unit, 5 * unit, unit, unit);

  // Soft horizon glow bar
  ctx.fillStyle = tier.palette.glow;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(0, h - 18, w, 18);
  ctx.globalAlpha = 1;

  drawDragon(ctx, Math.round(vw * 0.54), Math.round(vh * 0.54), tierId, time, {
    unit,
    direction: 1
  });
}
