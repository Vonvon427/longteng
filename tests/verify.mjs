import assert from 'node:assert/strict';
import { PROMPTS } from '../js/prompts.js';
import { matchAnswer, getSuggestions, getDailyPrompts, getFreePrompts, pickRareExamples } from '../js/matcher.js';
import { DRAGON_TIERS, getDragonTierByPoints } from '../js/dragons.js';
import { BIOMES, getBiomeForAltitude, getSkyPalette, drawBiomeSceneryForBiome } from '../js/biomes.js';

console.log(`Loaded ${PROMPTS.length} prompts.`);
assert.ok(PROMPTS.length >= 114, `Expected at least 114 prompts, got ${PROMPTS.length}`);

const vocabCount = PROMPTS.filter((p) => p.category === 'vocab').length;
const cultureCount = PROMPTS.filter((p) => p.category === 'culture').length;
console.log(`Categories -> vocab: ${vocabCount}, culture: ${cultureCount}`);
assert.ok(vocabCount >= 55, `Expected >= 55 vocab prompts, got ${vocabCount}`);
assert.ok(cultureCount >= 59, `Expected >= 59 culture prompts, got ${cultureCount}`);

const seenIds = new Set();
let totalAnswers = 0;
const requiredTiers = [10, 30, 60, 85, 100];

for (const prompt of PROMPTS) {
  assert.ok(prompt.id && !seenIds.has(prompt.id), `Duplicate or missing prompt id: ${prompt.id}`);
  seenIds.add(prompt.id);
  assert.ok(prompt.question && prompt.hint, `Missing question/hint on ${prompt.id}`);
  assert.ok(prompt.hint.length <= 72, `Hint too long (${prompt.hint.length} chars) on ${prompt.id}: ${prompt.hint}`);
  assert.ok(!/hanzi\s+ou\s+pinyin/i.test(prompt.hint), `Redundant format prefix in hint on ${prompt.id}: ${prompt.hint}`);
  assert.ok(!prompt.hint.includes('...'), `Multi-example ellipsis found in hint on ${prompt.id}: ${prompt.hint}`);
  assert.ok(Array.isArray(prompt.answers) && prompt.answers.length > 0, `Empty answers on ${prompt.id}`);

  const tierPresence = new Set();
  for (const ans of prompt.answers) {
    assert.ok(typeof ans.hanzi === 'string' && ans.hanzi.trim().length > 0, `Empty hanzi in ${prompt.id}`);
    assert.ok(typeof ans.pinyin === 'string' && ans.pinyin.trim().length > 0, `Empty pinyin in ${prompt.id}`);
    assert.ok(typeof ans.fr === 'string' && ans.fr.trim().length > 0, `Empty fr in ${prompt.id}`);
    assert.ok(requiredTiers.includes(ans.points), `Invalid tier ${ans.points} in ${prompt.id}/${ans.hanzi}`);
    const selfMatch = matchAnswer(prompt, ans.hanzi, { allowFrench: false });
    assert.ok(selfMatch.matched && selfMatch.answer.hanzi === ans.hanzi, `Self-match failed in ${prompt.id} for ${ans.hanzi}`);
    tierPresence.add(ans.points);
    totalAnswers++;
  }

  for (const t of requiredTiers) {
    assert.ok(tierPresence.has(t), `Prompt ${prompt.id} is missing tier ${t}`);
  }

  const count100 = prompt.answers.filter((a) => a.points === 100).length;
  assert.ok(count100 >= 1 && count100 <= 3, `Prompt ${prompt.id} must have 1..3 answers at 100 pts (got ${count100})`);
}

console.log(`Total graded answers across all prompts: ${totalAnswers}`);
assert.ok(totalAnswers >= 4000, `Expected >= 4000 total answers, got ${totalAnswers}`);

// Test BiangBiang noodles aliases, Hanzi, and French wrappers
const dishesPrompt = PROMPTS.find((p) => p.id === 'cul-dishes-noodles');
for (const input of ['biangbiang', 'Biang Biang', 'biangbiangmian', 'biang biang mian', '𰻞𰻞面', 'les nouilles biangbiang']) {
  const m = matchAnswer(dishesPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match in cul-dishes-noodles`);
  assert.equal(m.answer.points, 85, `Expected "${input}" to score 85 pts`);
}

for (const input of ['canard laqué', 'raviolis', 'riz cantonnais']) {
  const m = matchAnswer(dishesPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected French dish "${input}" to match`);
}

// Test cul-symbols-lucky with chiffre 8, oranges, enveloppe rouge, chauve-souris, crapaud à trois pattes
const luckyPrompt = PROMPTS.find((p) => p.id === 'cul-symbols-lucky');
assert.ok(luckyPrompt.answers.length >= 40, `Expected >= 40 lucky symbols, got ${luckyPrompt.answers.length}`);
for (const input of ['le chiffre 8', '8', 'huit', '八']) {
  const m = matchAnswer(luckyPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match 八 in cul-symbols-lucky`);
  assert.equal(m.answer.hanzi, '八');
}
for (const input of ['les oranges', 'orange', 'mandarine', '橘子']) {
  const m = matchAnswer(luckyPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match 橘子 in cul-symbols-lucky`);
  assert.equal(m.answer.hanzi, '橘子');
}
for (const input of ['enveloppe rouge', 'chauve-souris', 'crapaud à trois pattes']) {
  const m = matchAnswer(luckyPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected lucky symbol "${input}" to match`);
}

// Test cul-monuments in French
const monPrompt = PROMPTS.find((p) => p.id === 'cul-monuments');
for (const input of ['la cité interdite', 'la grande muraille', 'armée de terre cuite']) {
  const m = matchAnswer(monPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected monument "${input}" to match in French`);
}

// Test tone marks, numbered pinyin, plain pinyin, Hanzi
const animalPrompt = PROMPTS.find((p) => p.id === 'voc-animals');
for (const input of ['māo', 'mao1', 'mao', '猫']) {
  const m = matchAnswer(animalPrompt, input, { allowFrench: false });
  assert.equal(m.matched, true, `Expected "${input}" to match 猫`);
  assert.equal(m.answer.hanzi, '猫');
  assert.equal(m.answer.points, 10);
}

// Test fuzzy typo (xiongmoa -> 熊猫)
const fuzzyPanda = matchAnswer(animalPrompt, 'xiongmoa', { allowFrench: false });
assert.equal(fuzzyPanda.matched, true, 'Expected fuzzy match for xiongmoa');
assert.equal(fuzzyPanda.answer.hanzi, '熊猫');
assert.equal(fuzzyPanda.matchType, 'fuzzy');

// Test language modes:
// 1. culture_fr default: vocab rejects 'chat' with french_hint
const vocabFrenchNudge = matchAnswer(animalPrompt, 'chat', { allowFrench: false });
assert.equal(vocabFrenchNudge.matched, false);
assert.equal(vocabFrenchNudge.reason, 'french_hint');

// 2. all_fr: vocab accepts 'chat'
const vocabAllFr = matchAnswer(animalPrompt, 'chat', { allowFrench: true });
assert.equal(vocabAllFr.matched, true);
assert.equal(vocabAllFr.answer.hanzi, '猫');
assert.equal(vocabAllFr.matchType, 'fr');

// 3. zh_only: culture rejects 'orange' with french_hint when allowFrench: false
const cultureZhOnly = matchAnswer(luckyPrompt, 'orange', { allowFrench: false });
assert.equal(cultureZhOnly.matched, false);
assert.equal(cultureZhOnly.reason, 'french_hint');

// Test short invalid word does not match
const shortWrong = matchAnswer(animalPrompt, 'xyz', { allowFrench: true });
assert.equal(shortWrong.matched, false);
assert.equal(shortWrong.reason, 'unrecognized');

// Test ü -> v / u variants (lvcha & lucha -> 绿茶)
const drinkPrompt = PROMPTS.find((p) => p.id === 'voc-drinks');
for (const input of ['lvcha', 'lucha', 'lǜchá', '绿茶', '綠茶']) {
  const m = matchAnswer(drinkPrompt, input, { allowFrench: false });
  assert.equal(m.matched, true, `Expected "${input}" to match 绿茶`);
  assert.equal(m.answer.hanzi, '绿茶');
}

// Test apostrophe normalization (xi'an & xian -> 西安)
const cityPrompt = PROMPTS.find((p) => p.id === 'cul-cities');
for (const input of ["xi'an", 'xian', 'Xī’ān', '西安']) {
  const m = matchAnswer(cityPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match 西安`);
  assert.equal(m.answer.hanzi, '西安');
}

// Test daily generator determinism & balance
const dayA = getDailyPrompts('2026-12-12');
const dayB = getDailyPrompts('2026-12-12');
assert.equal(dayA.length, 7);
assert.deepEqual(dayA.map((p) => p.id), dayB.map((p) => p.id), 'Daily prompts must be deterministic');
assert.equal(new Set(dayA.map((p) => p.id)).size, 7, 'Daily prompts must be 7 distinct prompts');

const dayVocab = dayA.filter((p) => p.category === 'vocab').length;
const dayCulture = dayA.filter((p) => p.category === 'culture').length;
assert.ok(dayVocab >= 3 && dayCulture >= 3, `Daily prompts must balance vocab/culture (got ${dayVocab}/${dayCulture})`);

// Test free prompts modes
assert.equal(getFreePrompts('vocab').every((p) => p.category === 'vocab'), true);
assert.equal(getFreePrompts('culture').every((p) => p.category === 'culture'), true);
assert.equal(getFreePrompts('mixed').length, 7);

// Test rare examples picker
const rares = pickRareExamples(dishesPrompt, '饺子', 3);
assert.ok(rares.length === 3 && rares.every((r) => r.points >= 85));

// Test dragon tiers & biomes progression
assert.equal(DRAGON_TIERS.length, 6);
assert.equal(BIOMES.length, 6);
assert.equal(getDragonTierByPoints(0).id, 'liyu');
assert.equal(getDragonTierByPoints(10).id, 'jiaolong');
assert.equal(getDragonTierByPoints(30).id, 'fucanglong');
assert.equal(getDragonTierByPoints(60).id, 'qinglong');
assert.equal(getDragonTierByPoints(85).id, 'yinglong');
assert.equal(getDragonTierByPoints(100).id, 'huanglong');
assert.equal(getBiomeForAltitude(0).id, 'jiangnan');
assert.equal(getBiomeForAltitude(6500).id, 'tiangong');

// Test V3 autocomplete suggestions (getSuggestions)
const sugBiang = getSuggestions(dishesPrompt, 'biang', { allowFrench: true });
assert.ok(sugBiang.length >= 1 && sugBiang.length <= 5, 'biang suggestions length within 1..5');
assert.ok(sugBiang.some((s) => s.hanzi === 'BiangBiang面' && s.isTypoFallback === false), 'biang includes BiangBiang面');

const sugOranFr = getSuggestions(luckyPrompt, 'oran', { allowFrench: true });
assert.ok(sugOranFr.length >= 1 && sugOranFr.some((s) => s.hanzi === '橘子'), 'oran includes 橘子 when allowFrench=true');
const sugOranNoFr = getSuggestions(luckyPrompt, 'oran', { allowFrench: false });
assert.deepEqual(sugOranNoFr, [], 'oran returns [] when allowFrench=false');

const sugEight = getSuggestions(luckyPrompt, '8', { allowFrench: true });
assert.ok(sugEight.length >= 1 && sugEight.some((s) => s.hanzi === '八'), '8 suggests 八');

const sugCat = getSuggestions(animalPrompt, '猫', { allowFrench: false });
assert.ok(sugCat.length >= 1 && sugCat.length <= 5 && sugCat[0].hanzi === '猫', '猫 suggests 猫 first');
for (const item of sugCat) {
  assert.equal(item.fr, null, 'French translation hidden when allowFrench=false');
  assert.equal('points' in item, false, 'Suggestion must not expose points');
  assert.equal('tier' in item, false, 'Suggestion must not expose tier');
}

const sugTypo = getSuggestions(luckyPrompt, 'mandarime', { allowFrench: true });
assert.ok(sugTypo.length >= 1 && sugTypo.length <= 3, 'Typo fallback returns 1..3 items');
assert.ok(sugTypo.some((s) => s.hanzi === '橘子' && s.isTypoFallback === true), 'mandarime suggests 橘子 with isTypoFallback=true');

assert.deepEqual(getSuggestions(animalPrompt, 'a', { allowFrench: true }), [], 'Single Latin letter returns []');

// Test V4 general China culture prompts & biome transition export
assert.equal(typeof drawBiomeSceneryForBiome, 'function', 'drawBiomeSceneryForBiome must be exported');

const basicsPrompt = PROMPTS.find((p) => p.id === 'cul-china-basics');
for (const input of ['panda', 'grande muraille', 'baguettes']) {
  const m = matchAnswer(basicsPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match in cul-china-basics`);
}

const dailyLifePrompt = PROMPTS.find((p) => p.id === 'cul-daily-life-china');
for (const input of ['wechat', 'eau chaude', 'qr code']) {
  const m = matchAnswer(dailyLifePrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match in cul-daily-life-china`);
}

const religionPrompt = PROMPTS.find((p) => p.id === 'cul-religion-beliefs');
for (const input of ['bouddhisme', 'taoïsme']) {
  const m = matchAnswer(religionPrompt, input, { allowFrench: true });
  assert.equal(m.matched, true, `Expected "${input}" to match in cul-religion-beliefs`);
}

// Test V5 deeper China & thematic vocab prompts + 3-stop sky palette
assert.ok(getSkyPalette(0).mid, 'Starting Jiangnan sky must provide middle stop');

const legendsPrompt = PROMPTS.find((p) => p.id === 'cul-chinese-legends-tales');
assert.equal(matchAnswer(legendsPrompt, 'Mulan', { allowFrench: true }).matched, true);
assert.equal(matchAnswer(legendsPrompt, 'baishezhuan', { allowFrench: true }).matched, true);

const teaCeremonyPrompt = PROMPTS.find((p) => p.id === 'cul-tea-ceremony-ware');
assert.equal(matchAnswer(teaCeremonyPrompt, 'gaiwan', { allowFrench: true }).matched, true);
assert.equal(matchAnswer(teaCeremonyPrompt, '茶宠', { allowFrench: false }).matched, true);

const handRadPrompt = PROMPTS.find((p) => p.id === 'voc-hand-radical');
assert.equal(matchAnswer(handRadPrompt, 'dǎ', { allowFrench: false }).matched, true);
assert.equal(matchAnswer(handRadPrompt, '拥抱', { allowFrench: false }).matched, true);

const tastePrompt = PROMPTS.find((p) => p.id === 'voc-sweet-tastes-cooking');
assert.equal(matchAnswer(tastePrompt, 'tián', { allowFrench: false }).matched, true);
assert.equal(matchAnswer(tastePrompt, '五味俱全', { allowFrench: false }).answer.points, 100);

console.log('ALL V5 VERIFICATION CHECKS PASSED!');
