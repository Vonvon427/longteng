// Answer normalization, fuzzy matching, French-word nudge detection, and deterministic daily prompt picker

import { PROMPTS } from './prompts.js';

// Common French words so we can show a gentle hint ("Réponds en 汉字 ou en pinyin !")
const FRENCH_NUDGE_WORDS = new Set([
  'chat', 'chien', 'poisson', 'oiseau', 'cheval', 'tigre', 'panda', 'dragon', 'serpent', 'lapin',
  'pomme', 'banane', 'pasteque', 'fraise', 'tomate', 'carotte', 'orange', 'peche', 'mangue',
  'rouge', 'bleu', 'vert', 'jaune', 'noir', 'blanc', 'rose', 'gris', 'violet', 'marron',
  'eau', 'the', 'cafe', 'lait', 'biere', 'vin', 'jus', 'riz', 'nouilles', 'raviolis',
  'maman', 'papa', 'frere', 'soeur', 'fils', 'fille', 'famille', 'mere', 'pere',
  'voiture', 'train', 'avion', 'velo', 'bateau', 'metro', 'taxi', 'bus',
  'pekin', 'canton', 'chine', 'tibet', 'montagne', 'fleuve', 'riviere', 'mer', 'lac',
  'pluie', 'neige', 'vent', 'soleil', 'lune', 'nuage', 'etoile', 'feu', 'bois', 'arbre',
  'livre', 'stylo', 'table', 'chaise', 'telephone', 'ordinateur', 'parapluie', 'lanterne',
  'manger', 'boire', 'dormir', 'courir', 'lire', 'ecrire', 'aimer', 'bon', 'petit', 'grand',
  'professeur', 'medecin', 'etudiant', 'cuisinier', 'ecole', 'maison', 'hopital', 'parc',
  'oui', 'non', 'bonjour', 'merci', 'nouvelan', 'cerfvolant', 'papier', 'boussole', 'poudre'
]);

/**
 * Normalize Hanzi by removing spaces, punctuation, and tone dashes.
 */
export function normalizeHanzi(str) {
  return (str || '')
    .trim()
    .replace(/[\s\-·•'’"`.,!?;:()（）「」《》]/g, '');
}

/**
 * Strip Unicode combining tone marks, tone numbers (1-5), spaces, apostrophes & hyphens.
 * Returns normalized variants accounting for both `v` and `u` for ü (e.g., lvcha & lucha).
 */
export function normalizePinyinVariants(str) {
  if (!str) return [];
  // Normalize Unicode NFD, preserve ü/ǖ/ǘ/ǚ/ǜ info by mapping ü-based characters before stripping accents
  let s = str.trim().toLowerCase();
  s = s.replace(/[üǖǘǚǜ]/g, 'v');
  s = s.replace(/u:/g, 'v');
  // Strip diacritics (ā á ǎ à -> a, etc.)
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Strip tone numbers 1-5 attached to syllables
  s = s.replace(/[1-5]/g, '');
  // Keep only alphanumeric Latin chars
  s = s.replace(/[^a-z0-9]/g, '');

  if (!s) return [];
  const variants = new Set([s]);
  if (s.includes('v')) {
    variants.add(s.replace(/v/g, 'u'));
  }
  return Array.from(variants);
}

/**
 * Optimal String Alignment (Damerau-Levenshtein) distance for mild typo tolerance
 * (supports 1 substitution, insertion, deletion, or adjacent letter swap on >= 5 chars).
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function buildAnswerKeys(answer) {
  const hanziKeys = new Set();
  const h1 = normalizeHanzi(answer.hanzi);
  if (h1) hanziKeys.add(h1);
  if (answer.trad) {
    const h2 = normalizeHanzi(answer.trad);
    if (h2) hanziKeys.add(h2);
  }

  const pinyinKeys = new Set();
  for (const v of normalizePinyinVariants(answer.pinyin)) {
    pinyinKeys.add(v);
  }
  if (Array.isArray(answer.aliases)) {
    for (const al of answer.aliases) {
      const ah = normalizeHanzi(al);
      // If alias contains CJK characters, add to hanziKeys too
      if (/[\u3400-\u9FFF\u{20000}-\u{323AF}]/u.test(al)) {
        hanziKeys.add(ah);
      }
      for (const v of normalizePinyinVariants(al)) {
        pinyinKeys.add(v);
      }
    }
  }
  return { hanziKeys, pinyinKeys };
}

/**
 * Match a player input against a prompt's answer bank.
 * Returns { matched: true, answer, matchType } or { matched: false, reason }.
 */
export function matchAnswer(prompt, rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { matched: false, reason: 'empty' };
  }

  const inputHanzi = normalizeHanzi(trimmed);
  const inputPinyins = normalizePinyinVariants(trimmed);
  const hasCjk = /[\u3400-\u9FFF\u{20000}-\u{323AF}]/u.test(trimmed);

  // 1. Exact match pass (Hanzi or normalized Pinyin/alias)
  // If multiple match, prefer highest score so player gets best valid interpretation
  let bestExact = null;
  for (const ans of prompt.answers) {
    const { hanziKeys, pinyinKeys } = buildAnswerKeys(ans);
    if (hasCjk && hanziKeys.has(inputHanzi)) {
      if (!bestExact || ans.points > bestExact.points) {
        bestExact = { ans, matchType: 'hanzi' };
      }
    } else if (inputPinyins.some((ip) => pinyinKeys.has(ip))) {
      if (!bestExact || ans.points > bestExact.points) {
        bestExact = { ans, matchType: 'pinyin' };
      }
    }
  }

  if (bestExact) {
    return { matched: true, answer: bestExact.ans, matchType: bestExact.matchType };
  }

  // 2. Mild typo tolerance for Latin/Pinyin input >= 5 chars (edit distance <= 1)
  if (!hasCjk && inputPinyins.length > 0 && inputPinyins[0].length >= 5) {
    const query = inputPinyins[0];
    let bestFuzzy = null;
    for (const ans of prompt.answers) {
      const { pinyinKeys } = buildAnswerKeys(ans);
      for (const key of pinyinKeys) {
        if (key.length >= 5 && Math.abs(key.length - query.length) <= 1) {
          if (levenshtein(query, key) === 1) {
            if (!bestFuzzy || ans.points > bestFuzzy.points) {
              bestFuzzy = ans;
            }
          }
        }
      }
    }
    if (bestFuzzy) {
      return { matched: true, answer: bestFuzzy, matchType: 'fuzzy' };
    }
  }

  // 3. Detect if the player typed an obvious French word instead of Hanzi/Pinyin
  if (!hasCjk && inputPinyins.some((ip) => FRENCH_NUDGE_WORDS.has(ip))) {
    return { matched: false, reason: 'french_hint' };
  }

  return { matched: false, reason: 'unrecognized' };
}

/**
 * Pick 2-3 rare examples (85 or 100 pts) to display during round reveal.
 */
export function pickRareExamples(prompt, excludeHanzi = null, count = 3) {
  const rares = prompt.answers
    .filter((ans) => ans.points >= 85 && ans.hanzi !== excludeHanzi)
    .sort((x, y) => y.points - x.points);
  const selected = [];
  // Prefer mixing 100pt and 85pt
  const top100 = rares.filter((r) => r.points === 100);
  const top85 = rares.filter((r) => r.points === 85);
  if (top100.length > 0) selected.push(top100[0]);
  if (top85.length > 0) selected.push(top85[0]);
  for (const r of rares) {
    if (selected.length >= count) break;
    if (!selected.includes(r)) selected.push(r);
  }
  return selected.slice(0, count);
}

// Deterministic seeded PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashDateKey(dateKey) {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns 7 deterministic balanced prompts (4 vocab + 3 culture or 3 + 4) for a YYYY-MM-DD key.
 */
export function getDailyPrompts(dateKey = getLocalDateKey()) {
  const rng = mulberry32(hashDateKey(`longteng-${dateKey}`));
  const vocabs = shuffleWithRng(PROMPTS.filter((p) => p.category === 'vocab'), rng);
  const cultures = shuffleWithRng(PROMPTS.filter((p) => p.category === 'culture'), rng);

  const vocabCount = rng() > 0.5 ? 4 : 3;
  const cultureCount = 7 - vocabCount;

  const picked = [
    ...vocabs.slice(0, vocabCount),
    ...cultures.slice(0, cultureCount)
  ];
  return shuffleWithRng(picked, rng);
}

/**
 * Returns 7 prompts for Mode Libre according to selected theme ('mixed' | 'vocab' | 'culture').
 */
export function getFreePrompts(theme = 'mixed', recentIds = []) {
  const rng = () => Math.random();
  const recentSet = new Set(recentIds);

  const pickFromPool = (pool, count) => {
    const fresh = shuffleWithRng(pool.filter((p) => !recentSet.has(p.id)), rng);
    const stale = shuffleWithRng(pool.filter((p) => recentSet.has(p.id)), rng);
    return [...fresh, ...stale].slice(0, count);
  };

  if (theme === 'vocab') {
    return pickFromPool(PROMPTS.filter((p) => p.category === 'vocab'), 7);
  }
  if (theme === 'culture') {
    return pickFromPool(PROMPTS.filter((p) => p.category === 'culture'), 7);
  }

  // Mixed: 4 vocab + 3 culture or 3 + 4 shuffled
  const vCount = Math.random() > 0.5 ? 4 : 3;
  const cCount = 7 - vCount;
  const picked = [
    ...pickFromPool(PROMPTS.filter((p) => p.category === 'vocab'), vCount),
    ...pickFromPool(PROMPTS.filter((p) => p.category === 'culture'), cCount)
  ];
  return shuffleWithRng(picked, rng);
}
