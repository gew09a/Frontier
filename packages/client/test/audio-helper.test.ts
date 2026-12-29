// @ts-expect-error node types are not part of the client build
import { existsSync, readFileSync } from 'node:fs';
// @ts-expect-error node types are not part of the client build
import { dirname, resolve } from 'node:path';
// @ts-expect-error node types are not part of the client build
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';

const HELPER = fileURLToPath(new URL('../src/audio/render.worker.ts', import.meta.url));

/** Every file it takes along, and what it asks of other packages; what is only a type is gone once it is built. */
function baggage(from: string, files = new Set<string>(), others = new Set<string>()): { files: Set<string>; others: Set<string> } {
  if (files.has(from)) return { files, others };
  files.add(from);
  for (const [, what, path] of readFileSync(from, 'utf8').matchAll(/^(?:import|export)\s+(?:([^;]*?)\s+from\s+)?'([^']+)'/gm)) {
    if (/^type\b/.test(what ?? '')) continue;
    if (!path!.startsWith('.')) { others.add(path!); continue; }
    const at = resolve(dirname(from), path!); expect(existsSync(at), `${path} in ${from}`).toBe(true);
    baggage(at, files, others);
  }
  return { files, others };
}

/** Everybody fetches it with the first picture, on the slowest line there is. One wrong line made 4.3 MB out of 0.1. */
it('the helper that makes the sounds takes the recipes along and not the world', () => {
  const { files, others } = baggage(HELPER);
  expect(files.size).toBeGreaterThan(5);
  expect([...others].filter((o) => o === '@frontier/shared')).toEqual([]);
  expect([...files].filter((f) => f.includes('/render/'))).toEqual([]);
});

it('nobody fetches the sounds of the second world but whoever plays it, and those come without the rest', () => {
  expect([...baggage(HELPER).files].filter((f) => f.includes('/audio/frontline/'))).toEqual([]);
  const { files, others } = baggage(fileURLToPath(new URL('../src/audio/frontline/render.worker.ts', import.meta.url)));
  expect([...others].filter((o) => o === '@frontier/shared')).toEqual([]); expect([...files].filter((f) => f.endsWith('/audio/bank.ts') || f.includes('/render/'))).toEqual([]);
});

it('asks the right helper for each sound, once, and never for those of the other world at the start', async () => {
  vi.useFakeTimers();
  const made: { url: string; asked: { name: string; take: number }[]; onmessage: ((e: unknown) => void) | null; ended: boolean }[] = [];
  vi.stubGlobal('window', { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) });
  vi.stubGlobal('Worker', class { url: string; asked: { name: string; take: number }[] = []; onmessage = null; ended = false; constructor(u: URL) { this.url = String(u); made.push(this); } postMessage(l: { name: string; take: number }[]) { this.asked = l; } terminate() { this.ended = true; } });
  try {
    const { createLibrary } = await import('../src/audio/library.ts'), { addSounds } = await import('../src/audio/bank.ts'), { FRONT_BANK, FRONT_SOUNDS } = await import('../src/audio/frontline/bank.ts');
    addSounds(FRONT_BANK);
    const lib = createLibrary({ createBuffer: (_c: number, length: number) => ({ length, getChannelData: () => new Float32Array(length) }) } as unknown as BaseAudioContext);
    expect(made).toHaveLength(1); expect(made[0]!.url).toMatch(/audio\/render\.worker\.ts$/); expect(made[0]!.asked.filter((j) => (FRONT_SOUNDS as string[]).includes(j.name))).toEqual([]);
    for (const n of ['war_horn', 'village_bell', 'snip', 'war_horn'] as const) expect(lib.take(n)).toBeNull();
    vi.advanceTimersByTime(500);
    const [old, front] = [made[1]!, made[2]!]; expect(made).toHaveLength(3);
    expect(old.url).toMatch(/audio\/render\.worker\.ts$/); expect(new Set(old.asked.map((j) => j.name))).toEqual(new Set(['snip']));
    expect(front.url).toMatch(/audio\/frontline\/render\.worker\.ts$/); expect(front.asked.map((j) => `${j.name}${j.take}`).sort()).toEqual(['village_bell0', 'village_bell1', 'village_bell2', 'village_bell3', 'war_horn0', 'war_horn1']);
    for (const j of front.asked) front.onmessage!({ data: { ...j, data: new Float32Array(8) } });
    expect(front.ended).toBe(true); expect(lib.take('war_horn')).not.toBeNull(); expect(old.ended).toBe(false); lib.dispose(); expect(old.ended).toBe(true);
  } finally { vi.unstubAllGlobals(); vi.useRealTimers(); }
});
