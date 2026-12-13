// Combined 54 bilingual prompts (28 Vocabulaire + 26 Culture chinoise)

import { VOCAB_PROMPTS } from './prompts-vocab.js';
import { CULTURE_PROMPTS } from './prompts-culture.js';

export { VOCAB_PROMPTS, CULTURE_PROMPTS };
export const PROMPTS = [...VOCAB_PROMPTS, ...CULTURE_PROMPTS];
