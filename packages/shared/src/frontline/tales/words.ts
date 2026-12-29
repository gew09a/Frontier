/** What somebody says about one step of the way from their place to ours. `{place}`, `{captain}`, `{n}` (camps, as a word) and `{size}` (of us it takes, as a word) are filled in. */
export interface Words { name: string; text: string; wait: string; done: string; calls?: string; cheers?: string; /** When it is done already, the first thing or all of it, by whoever's hand (terms.ts). */ late?: string; over?: string }
/** The steps every node goes through, in their order (chain.ts). */
export type Step = 'go' | 'picket' | 'line' | 'goods' | 'camps' | 'captain' | 'wagon' | 'build' | 'after';
export type NodeWords = Partial<Record<Step, Words>>;
/** What everybody says who has nothing of his own to say: several to a step, and each has to be true of any place there is. */
export type WordPool = Readonly<Record<Step, readonly Words[]>>;
export const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'] as const;
export const fill = (s: string, o: Readonly<Record<string, string>>): string => s.replace(/\{(\w+)\}/g, (all, k: string) => o[k] ?? all).replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
