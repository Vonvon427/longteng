// Answer normalization (Hanzi, Pinyin, French), fuzzy matching, and deterministic daily/free prompt pickers

import { PROMPTS } from './prompts.js?v=5';

// Common French words so we can show a gentle hint when French is disabled on vocab/zh_only rounds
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

const FR_ARTICLES = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux']);
const FR_WRAPPERS = new Set([
  'chiffre', 'numero', 'nombre', 'fete', 'dynastie', 'mont', 'monts', 'lac', 'fleuve',
  'riviere', 'nouilles', 'nouille', 'plat', 'symbole', 'signe', 'annee', 'temple',
  'palais', 'tour', 'programme', 'ville', 'province', 'region', 'instrument', 'art'
]);

/**
 * Normalize Hanzi by removing spaces, punctuation, and tone dashes.
 */
export function normalizeHanzi(str) {
  return (str || '')
    .trim()
    .replace(/[\s\-·•'’"`.,!?;:()（）「」《》«»]/g, '');
}

/**
 * Strip Unicode combining tone marks, tone numbers (1-5), spaces, apostrophes & hyphens.
 * Returns normalized variants accounting for both `v` and `u` for ü (e.g., lvcha & lucha).
 */
export function normalizePinyinVariants(str) {
  if (!str) return [];
  let s = str.trim().toLowerCase();
  s = s.replace(/[üǖǘǚǜ]/g, 'v');
  s = s.replace(/u:/g, 'v');
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[1-5]/g, '');
  s = s.replace(/[^a-z0-9]/g, '');

  if (!s) return [];
  const variants = new Set([s]);
  if (s.includes('v')) {
    variants.add(s.replace(/v/g, 'u'));
  }
  return Array.from(variants);
}

function singularizeToken(tok) {
  if (tok.length <= 3) return tok;
  if (tok.endsWith('eaux')) return tok.slice(0, -1); // eaux -> eau (gateaux -> gateau, bateaux -> bateau)
  if (tok.endsWith('aux') && tok.length >= 5) return `${tok.slice(0, -3)}al`; // chevaux -> cheval
  if (tok.endsWith('oux') && tok.length >= 5) return tok.slice(0, -1);
  if (tok.endsWith('eux') && tok.length >= 5) return tok.slice(0, -1);
  if (tok.endsWith('s') && !tok.endsWith('ss') && !tok.endsWith('us')) return tok.slice(0, -1);
  return tok;
}

/**
 * Normalize a French answer phrase into clean matching keys:
 * - Preserves digits 0-9 (e.g., "8", "chiffre 8", "6", "9")
 * - Normalizes œ/æ and accents
 * - Strips leading articles (le/la/les/l'/un/une/des/du/de) and wrapper prefixes (chiffre/fete/dynastie/nouilles...)
 * - Generates singular/plural forms word-by-word
 */
export function normalizeFrenchVariants(str) {
  if (!str) return [];
  let s = str.trim().toLowerCase();
  s = s.replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Replace non-alphanumeric separators with spaces
  s = s.replace(/[^a-z0-9]+/g, ' ').trim();
  if (!s) return [];

  const tokens = s.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const variants = new Set();
  const addTokens = (toks) => {
    if (toks.length === 0) return;
    variants.add(toks.join(''));
    const singulars = toks.map(singularizeToken);
    variants.add(singulars.join(''));
  };

  addTokens(tokens);

  // Strip leading French articles (e.g., "les oranges", "l'armee de terre cuite", "le 8")
  let noArt = [...tokens];
  while (noArt.length > 1 && FR_ARTICLES.has(noArt[0])) {
    noArt.shift();
  }
  addTokens(noArt);

  // Also strip optional wrapper prefix + connecting articles (e.g., "chiffre 8" -> "8", "fete des lanternes" -> "lanternes", "nouilles biangbiang" -> "biangbiang")
  if (noArt.length > 1 && FR_WRAPPERS.has(noArt[0])) {
    const unwrapped = noArt.slice(1);
    while (unwrapped.length > 1 && FR_ARTICLES.has(unwrapped[0])) {
      unwrapped.shift();
    }
    addTokens(unwrapped);
  }

  return Array.from(variants).filter(Boolean);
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

function extractFrenchSegments(frText) {
  if (!frText) return [];
  // Remove parenthetical notes and quote characters
  const base = frText.replace(/\([^)]*\)/g, ' ').replace(/[«»"'’!?]/g, ' ');
  return base
    .split(/[/,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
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
      if (/[\u3400-\u9FFF\u{20000}-\u{323AF}]/u.test(al)) {
        hanziKeys.add(ah);
      }
      for (const v of normalizePinyinVariants(al)) {
        pinyinKeys.add(v);
      }
    }
  }

  const frenchKeys = new Set();
  for (const seg of extractFrenchSegments(answer.fr)) {
    for (const v of normalizeFrenchVariants(seg)) {
      frenchKeys.add(v);
    }
  }
  if (Array.isArray(answer.frAliases)) {
    for (const fal of answer.frAliases) {
      for (const v of normalizeFrenchVariants(fal)) {
        frenchKeys.add(v);
      }
    }
  }

  return { hanziKeys, pinyinKeys, frenchKeys };
}

/**
 * Match a player input against a prompt's answer bank.
 * @param {object} prompt
 * @param {string} rawInput
 * @param {{ allowFrench?: boolean }} options
 * Returns { matched: true, answer, matchType } or { matched: false, reason }.
 */
export function matchAnswer(prompt, rawInput, options = {}) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { matched: false, reason: 'empty' };
  }

  const allowFrench = options.allowFrench ?? (prompt.category === 'culture');
  const inputHanzi = normalizeHanzi(trimmed);
  const inputPinyins = normalizePinyinVariants(trimmed);
  const inputFrenches = normalizeFrenchVariants(trimmed);
  const hasCjk = /[\u3400-\u9FFF\u{20000}-\u{323AF}]/u.test(trimmed);

  // 1. Exact match pass (Hanzi, Pinyin, and French if allowed)
  let bestExact = null;
  let matchedDisallowedFrench = false;

  for (const ans of prompt.answers) {
    const { hanziKeys, pinyinKeys, frenchKeys } = buildAnswerKeys(ans);
    if (hasCjk && hanziKeys.has(inputHanzi)) {
      if (!bestExact || ans.points > bestExact.points) {
        bestExact = { ans, matchType: 'hanzi' };
      }
    } else if (inputPinyins.some((ip) => pinyinKeys.has(ip))) {
      if (!bestExact || ans.points > bestExact.points) {
        bestExact = { ans, matchType: 'pinyin' };
      }
    } else if (!hasCjk && inputFrenches.some((ifr) => frenchKeys.has(ifr))) {
      if (allowFrench) {
        if (!bestExact || ans.points > bestExact.points) {
          bestExact = { ans, matchType: 'fr' };
        }
      } else {
        matchedDisallowedFrench = true;
      }
    }
  }

  if (bestExact) {
    return { matched: true, answer: bestExact.ans, matchType: bestExact.matchType };
  }

  // 2. Mild typo tolerance for Latin inputs >= 5 chars (edit distance <= 1)
  if (!hasCjk && inputPinyins.length > 0) {
    const pyQuery = inputPinyins[0];
    const frQueries = inputFrenches.filter((f) => f.length >= 5);
    let bestFuzzy = null;
    let fuzzyType = 'fuzzy';

    for (const ans of prompt.answers) {
      const { pinyinKeys, frenchKeys } = buildAnswerKeys(ans);
      if (pyQuery.length >= 5) {
        for (const key of pinyinKeys) {
          if (key.length >= 5 && Math.abs(key.length - pyQuery.length) <= 1) {
            if (levenshtein(pyQuery, key) === 1) {
              if (!bestFuzzy || ans.points > bestFuzzy.points) {
                bestFuzzy = ans;
                fuzzyType = 'fuzzy';
              }
            }
          }
        }
      }
      if (allowFrench && frQueries.length > 0) {
        for (const fq of frQueries) {
          for (const fkey of frenchKeys) {
            if (fkey.length >= 5 && Math.abs(fkey.length - fq.length) <= 1) {
              if (levenshtein(fq, fkey) === 1) {
                if (!bestFuzzy || ans.points > bestFuzzy.points) {
                  bestFuzzy = ans;
                  fuzzyType = 'fuzzy_fr';
                }
              }
            }
          }
        }
      }
    }

    if (bestFuzzy) {
      return { matched: true, answer: bestFuzzy, matchType: fuzzyType };
    }
  }

  // 3. Detect French input when French is disallowed on this round
  if (!hasCjk && !allowFrench) {
    if (matchedDisallowedFrench || inputPinyins.some((ip) => FRENCH_NUDGE_WORDS.has(ip))) {
      return { matched: false, reason: 'french_hint' };
    }
  }

  return { matched: false, reason: 'unrecognized' };
}

function extractWordTokens(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

/**
 * Compute autocomplete suggestions while player types, without spoiling points/tiers.
 * @param {object} prompt
 * @param {string} rawInput
 * @param {{ allowFrench?: boolean, limit?: number }} options
 */
export function getSuggestions(prompt, rawInput, { allowFrench = false, limit = 5 } = {}) {
  const trimmed = (rawInput || '').trim();
  if (!prompt || !Array.isArray(prompt.answers) || !trimmed || limit <= 0) {
    return [];
  }

  const hasCjk = /[\u3400-\u9FFF\u{20000}-\u{323AF}]/u.test(trimmed);
  const isDigitsOnly = /^[0-9]+$/.test(trimmed);
  const inputHanzi = normalizeHanzi(trimmed);
  const inputPinyins = normalizePinyinVariants(trimmed);
  const inputFrenches = allowFrench ? normalizeFrenchVariants(trimmed) : [];
  const primaryLatin = inputPinyins[0] || '';
  const frenchQuery = inputFrenches[0] || '';

  if (hasCjk) {
    if (inputHanzi.length < 1) return [];
  } else if (isDigitsOnly) {
    if (trimmed.length < 1) return [];
  } else {
    if (primaryLatin.length < 2 && frenchQuery.length < 2) return [];
  }

  const primaryHits = [];
  const seenHanzi = new Set();

  for (const ans of prompt.answers) {
    const { hanziKeys, pinyinKeys, frenchKeys } = buildAnswerKeys(ans);
    let bestRank = Infinity;
    let bestKeyLen = 999;

    if (hasCjk) {
      for (const hk of hanziKeys) {
        if (hk === inputHanzi) {
          bestRank = 0;
          bestKeyLen = hk.length;
          break;
        }
        if (hk.startsWith(inputHanzi) && bestRank > 1) {
          bestRank = 1;
          bestKeyLen = Math.min(bestKeyLen, hk.length);
        } else if (hk.includes(inputHanzi) && bestRank > 2) {
          bestRank = 2;
          bestKeyLen = Math.min(bestKeyLen, hk.length);
        }
      }
    } else if (isDigitsOnly) {
      for (const pk of pinyinKeys) {
        if (pk === trimmed) {
          bestRank = 0;
          bestKeyLen = pk.length;
        }
      }
      if (allowFrench && bestRank > 0) {
        for (const fk of frenchKeys) {
          if (fk === trimmed) {
            bestRank = 0;
            bestKeyLen = fk.length;
            break;
          }
        }
      }
    } else {
      for (const pk of pinyinKeys) {
        for (const ip of inputPinyins) {
          if (!ip) continue;
          if (pk === ip) {
            bestRank = 0;
            bestKeyLen = Math.min(bestKeyLen, pk.length);
          } else if (pk.startsWith(ip) && bestRank >= 1) {
            bestRank = Math.min(bestRank, 1);
            bestKeyLen = Math.min(bestKeyLen, pk.length);
          }
        }
      }

      if (bestRank > 2 && primaryLatin.length >= 2) {
        const pyWords = extractWordTokens(ans.pinyin);
        for (const pw of pyWords) {
          if (pw.startsWith(primaryLatin)) {
            bestRank = 2;
            bestKeyLen = Math.min(bestKeyLen, pw.length);
          }
        }
      }

      if (allowFrench) {
        for (const fk of frenchKeys) {
          for (const ifr of inputFrenches) {
            if (!ifr) continue;
            if (fk === ifr) {
              bestRank = 0;
              bestKeyLen = Math.min(bestKeyLen, fk.length);
            } else if (fk.startsWith(ifr) && bestRank >= 1) {
              bestRank = Math.min(bestRank, 1);
              bestKeyLen = Math.min(bestKeyLen, fk.length);
            }
          }
        }

        if (bestRank > 2 && frenchQuery.length >= 3) {
          const frRawList = [ans.fr, ...(ans.frAliases || [])];
          for (const rawFr of frRawList) {
            for (const fw of extractWordTokens(rawFr)) {
              if (fw.startsWith(frenchQuery)) {
                bestRank = 2;
                bestKeyLen = Math.min(bestKeyLen, fw.length);
              }
            }
          }
        }
      }
    }

    if (bestRank < Infinity && !seenHanzi.has(ans.hanzi)) {
      seenHanzi.add(ans.hanzi);
      primaryHits.push({ ans, rank: bestRank, keyLen: bestKeyLen, isTypoFallback: false });
    }
  }

  if (primaryHits.length > 0) {
    primaryHits.sort(
      (x, y) =>
        x.rank - y.rank ||
        x.ans.points - y.ans.points ||
        x.keyLen - y.keyLen ||
        x.ans.hanzi.localeCompare(y.ans.hanzi)
    );
    return primaryHits.slice(0, limit).map(({ ans, isTypoFallback }) => ({
      hanzi: ans.hanzi,
      pinyin: ans.pinyin,
      fr: allowFrench ? ans.fr : null,
      submitValue: ans.hanzi,
      isTypoFallback,
    }));
  }

  // Fallback pass for Latin typos / mid-word substrings (>= 4 chars)
  const fallbackQuery = primaryLatin.length >= frenchQuery.length ? primaryLatin : frenchQuery;
  if (!hasCjk && !isDigitsOnly && fallbackQuery.length >= 4) {
    const maxDist = fallbackQuery.length >= 7 ? 2 : 1;
    const fallbackHits = [];
    const fallbackSeen = new Set();

    for (const ans of prompt.answers) {
      const { pinyinKeys, frenchKeys } = buildAnswerKeys(ans);
      let bestDist = Infinity;
      let bestKeyLen = 999;

      for (const pk of pinyinKeys) {
        if (pk.includes(primaryLatin)) {
          bestDist = 0;
          bestKeyLen = Math.min(bestKeyLen, pk.length);
        } else if (Math.abs(pk.length - primaryLatin.length) <= maxDist) {
          const d = levenshtein(primaryLatin, pk);
          if (d <= maxDist && d < bestDist) {
            bestDist = d;
            bestKeyLen = pk.length;
          }
        }
      }

      if (allowFrench) {
        const frCandidates = new Set(frenchKeys);
        for (const rawFr of [ans.fr, ...(ans.frAliases || [])]) {
          for (const fw of extractWordTokens(rawFr)) {
            if (fw.length >= 4) frCandidates.add(fw);
          }
        }
        const fQueries = inputFrenches.length ? inputFrenches : [fallbackQuery];
        for (const fk of frCandidates) {
          for (const fq of fQueries) {
            if (!fq) continue;
            if (fk.includes(fq)) {
              bestDist = 0;
              bestKeyLen = Math.min(bestKeyLen, fk.length);
            } else if (Math.abs(fk.length - fq.length) <= maxDist) {
              const d = levenshtein(fq, fk);
              if (d <= maxDist && d < bestDist) {
                bestDist = d;
                bestKeyLen = fk.length;
              }
            }
          }
        }
      }

      if (bestDist < Infinity && !fallbackSeen.has(ans.hanzi)) {
        fallbackSeen.add(ans.hanzi);
        fallbackHits.push({ ans, dist: bestDist, keyLen: bestKeyLen, isTypoFallback: true });
      }
    }

    if (fallbackHits.length > 0) {
      fallbackHits.sort(
        (x, y) =>
          x.dist - y.dist ||
          x.ans.points - y.ans.points ||
          x.keyLen - y.keyLen ||
          x.ans.hanzi.localeCompare(y.ans.hanzi)
      );
      return fallbackHits.slice(0, Math.min(3, limit)).map(({ ans, isTypoFallback }) => ({
        hanzi: ans.hanzi,
        pinyin: ans.pinyin,
        fr: allowFrench ? ans.fr : null,
        submitValue: ans.hanzi,
        isTypoFallback,
      }));
    }
  }

  return [];
}

/**
 * Pick 2-3 rare examples (85 or 100 pts) to display during round reveal.
 */
export function pickRareExamples(prompt, excludeHanzi = null, count = 3) {
  const rares = prompt.answers
    .filter((ans) => ans.points >= 85 && ans.hanzi !== excludeHanzi)
    .sort((x, y) => y.points - x.points);
  const selected = [];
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

  const vCount = Math.random() > 0.5 ? 4 : 3;
  const cCount = 7 - vCount;
  const picked = [
    ...pickFromPool(PROMPTS.filter((p) => p.category === 'vocab'), vCount),
    ...pickFromPool(PROMPTS.filter((p) => p.category === 'culture'), cCount)
  ];
  return shuffleWithRng(picked, rng);
}
