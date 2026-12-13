// Banque combinée modulaire (Vocabulaire + Culture chinoise + extensions)

import { VOCAB_PROMPTS as BASE_VOCAB_PROMPTS } from './prompts-vocab.js';
import { CULTURE_PROMPTS as BASE_CULTURE_PROMPTS } from './prompts-culture.js';
import { EXTRA_ANSWERS, EXTRA_PROMPTS } from './prompts-expansion-1.js';

function normKey(hanzi) {
  return String(hanzi || '').trim().replace(/\s+/g, '');
}

function mergePrompts(baseList, category) {
  const merged = baseList.map((prompt) => {
    const extras = EXTRA_ANSWERS[prompt.id];
    if (!extras || extras.length === 0) return prompt;
    const seen = new Set(prompt.answers.map((ans) => normKey(ans.hanzi)));
    const added = [];
    for (const item of extras) {
      const key = normKey(item.hanzi);
      if (key && !seen.has(key)) {
        seen.add(key);
        added.push(item);
      }
    }
    if (added.length === 0) return prompt;
    return {
      ...prompt,
      answers: [...prompt.answers, ...added],
    };
  });

  for (const extraPrompt of EXTRA_PROMPTS) {
    if (extraPrompt.category === category) {
      merged.push(extraPrompt);
    }
  }
  return merged;
}

export const VOCAB_PROMPTS = mergePrompts(BASE_VOCAB_PROMPTS, 'vocab');
export const CULTURE_PROMPTS = mergePrompts(BASE_CULTURE_PROMPTS, 'culture');
export const PROMPTS = [...VOCAB_PROMPTS, ...CULTURE_PROMPTS];
