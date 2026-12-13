// Banque combinée modulaire (Vocabulaire + Culture chinoise + extensions)

import { VOCAB_PROMPTS as BASE_VOCAB_PROMPTS } from './prompts-vocab.js?v=5';
import { CULTURE_PROMPTS as BASE_CULTURE_PROMPTS } from './prompts-culture.js?v=5';
import { EXTRA_ANSWERS as EXTRA_ANSWERS_1, EXTRA_PROMPTS as EXTRA_PROMPTS_1 } from './prompts-expansion-1.js?v=5';
import { EXTRA_ANSWERS_2, EXTRA_PROMPTS_2 } from './prompts-expansion-2.js?v=5';
import { EXTRA_ANSWERS_3, EXTRA_PROMPTS_3 } from './prompts-expansion-3.js?v=5';

const EXPANSIONS = [
  { answers: EXTRA_ANSWERS_1, prompts: EXTRA_PROMPTS_1 },
  { answers: EXTRA_ANSWERS_2, prompts: EXTRA_PROMPTS_2 },
  { answers: EXTRA_ANSWERS_3, prompts: EXTRA_PROMPTS_3 },
];

function normKey(hanzi) {
  return String(hanzi || '').trim().replace(/\s+/g, '');
}

function mergePrompts(baseList, category) {
  const merged = baseList.map((prompt) => {
    const seen = new Set(prompt.answers.map((ans) => normKey(ans.hanzi)));
    const added = [];
    for (const exp of EXPANSIONS) {
      const extras = exp.answers && exp.answers[prompt.id];
      if (!extras || extras.length === 0) continue;
      for (const item of extras) {
        const key = normKey(item.hanzi);
        if (key && !seen.has(key)) {
          seen.add(key);
          added.push(item);
        }
      }
    }
    if (added.length === 0) return prompt;
    return {
      ...prompt,
      answers: [...prompt.answers, ...added],
    };
  });

  const byId = new Map(merged.map((p) => [p.id, p]));
  for (const exp of EXPANSIONS) {
    for (const extraPrompt of exp.prompts || []) {
      if (extraPrompt.category !== category) continue;
      if (byId.has(extraPrompt.id)) continue;
      const seen = new Set(extraPrompt.answers.map((ans) => normKey(ans.hanzi)));
      const extraAns = [];
      for (const expAns of EXPANSIONS) {
        const list = expAns.answers && expAns.answers[extraPrompt.id];
        if (!list) continue;
        for (const item of list) {
          const key = normKey(item.hanzi);
          if (key && !seen.has(key)) {
            seen.add(key);
            extraAns.push(item);
          }
        }
      }
      const hydrated = extraAns.length
        ? { ...extraPrompt, answers: [...extraPrompt.answers, ...extraAns] }
        : extraPrompt;
      merged.push(hydrated);
      byId.set(hydrated.id, hydrated);
    }
  }
  return merged;
}

export const VOCAB_PROMPTS = mergePrompts(BASE_VOCAB_PROMPTS, 'vocab');
export const CULTURE_PROMPTS = mergePrompts(BASE_CULTURE_PROMPTS, 'culture');
export const PROMPTS = [...VOCAB_PROMPTS, ...CULTURE_PROMPTS];
