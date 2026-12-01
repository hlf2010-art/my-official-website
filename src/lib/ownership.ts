/* Which work is Mars's own and which was done for an employer. Every place
   that lists projects reads this one set, so the split stays consistent. */
export const INDEPENDENT_IDS = new Set(['sympo', 'ai-short-drama']);
export const isIndependent = (id: string) => INDEPENDENT_IDS.has(id);
