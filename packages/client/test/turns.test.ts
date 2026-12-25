import { describe, expect, it } from 'vitest';
import { createTurns, runSteps, type Steps } from '../src/steps.ts';

function* work(name: string, n: number, log: string[]): Steps<string> { for (let i = 0; i < n; i++) { log.push(name); yield i / n; } return name; }
const soon = (): Promise<void> => new Promise((r) => { setTimeout(r, 20); });

describe('two worlds that are being built', () => {
  it('the one that is wanted goes on alone; the other one stands still where it is, until somebody wants it after all', async () => {
    const turns = createTurns<string>(), log: string[] = [], run = (name: string) => runSteps(work(name, 40, log), () => 0, () => {}, () => turns.hold(name));
    turns.take('vale');
    const vale = run('vale'); await Promise.resolve(); let done = false; void vale.then(() => { done = true; });
    const begun = log.length; expect(begun).toBeGreaterThan(0);
    turns.take('land');
    expect(await run('land')).toBe('land'); await soon();
    // At most the slice it was in.
    expect(log.filter((l) => l === 'vale').length).toBeLessThanOrEqual(begun + 1); expect(done).toBe(false);
    turns.take('vale'); expect(await vale).toBe('vale'); expect(log.filter((l) => l === 'vale')).toHaveLength(40);
  });
  it('nobody waits when nobody has been preferred', async () => {
    const turns = createTurns<string>(), log: string[] = [];
    expect(await Promise.all(['a', 'b'].map((n) => runSteps(work(n, 5, log), () => 0, () => {}, () => turns.hold(n))))).toEqual(['a', 'b']);
  });
});
