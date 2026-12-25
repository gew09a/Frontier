import { ENEMIES, ERRANDS, HUB_BODIES, PASTIMES, SKY_DAY_MS, TRADES, TRADE_OF, WAYSIDES, kindOfBody } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { songAt } from '../src/audio/doings.ts';
import { pastimeClips } from '../src/render/characters/clips/pastimes.ts';
import { CHANNEL_COUNT } from '../src/render/characters/channels.ts';
import { KNOWN_CHARACTERS, definitionFor } from '../src/render/characters/registry.ts';

/** What the server says somebody is doing has to be something his body can show. */
describe('pastimes', () => {
  // Two legs of the bogs scratch about in the mud with whatever clip they have; nobody misses it.
  const SHRUGS = new Set(['mire:dig']);
  it('have a clip for every body that is told to do them', () => {
    const missing: string[] = [];
    for (const d of Object.values(ENEMIES)) {
      const kind = kindOfBody(d); if (!kind) continue;
      const clips = pastimeClips(definitionFor(d.body ?? d.id, 'enemy').rig);
      for (const p of PASTIMES[kind]) if (!clips[p.doing] && !SHRUGS.has(`${kind}:${p.doing}`)) missing.push(`${d.body ?? d.id} ${p.doing}`);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
  it('are loops: they end as they began, and hold no nonsense', () => {
    for (const body of ['crab_giant', 'beetle', 'serpent_giant', 'carrion_bird', 'drakeling', 'mirejaw', 'frog_giant', 'marchwing', 'boar', 'cutthroat']) for (const [doing, c] of Object.entries(pastimeClips(definitionFor(body, 'enemy').rig))) {
      expect(c!.dur, `${body} ${doing}`).toBeGreaterThan(900);
      let odd = 0; JSON.stringify(c, (_k, v: unknown) => { if (typeof v === 'number' && !Number.isFinite(v)) odd++; return v; }); expect(odd, `${body} ${doing}`).toBe(0);
    }
    expect(CHANNEL_COUNT).toBeGreaterThan(40);
  });
  it('of townspeople can be shown by people', () => {
    const clips = pastimeClips(definitionFor('villager', 'npc').rig);
    for (const doing of [...ERRANDS.map((q) => q.doing), ...Object.values(TRADES)]) if (doing !== 'dig') expect(clips[doing!], doing).toBeDefined();
  });
});
describe('the people of the towns out there', () => {
  it('have bodies, and those can show what they are at', () => {
    for (const body of [...HUB_BODIES, ...Object.keys(TRADE_OF)]) expect(KNOWN_CHARACTERS, body).toContain(body);
    for (const body of HUB_BODIES) { const clips = pastimeClips(definitionFor(body, 'npc').rig); for (const doing of ['talk', 'watch', 'sweep', 'chop', 'sit', 'warm'] as const) expect(clips[doing], `${body} ${doing}`).toBeDefined(); }
  });
});
describe('those one meets by the road', () => {
  it('have bodies, and can show what they do while they wait', () => {
    for (const d of WAYSIDES) for (const c of d.folk) { expect(KNOWN_CHARACTERS, c.body).toContain(c.body); const clips = pastimeClips(definitionFor(c.body, 'npc').rig); for (const doing of d.plot === 'quiet' ? [c.doing ?? 'talk', ...d.play!.flatMap((b) => (b.doing ? [b.doing] : []))] : d.plot === 'stand' ? (['drill', 'talk'] as const) : (['talk', 'watch'] as const)) expect(clips[doing], `${c.body} ${doing}`).toBeDefined(); }
    for (const body of WAYSIDES.flatMap((d) => [...(d.beasts ? [d.beasts.body] : []), ...(d.prop ? [d.prop.body] : [])])) expect(KNOWN_CHARACTERS, body).toContain(body);
    expect(pastimeClips(definitionFor('ram', 'npc').rig).watch).toBeDefined();
    for (const d of WAYSIDES) if (d.beasts?.doing && d.beasts.body !== 'goose') expect(pastimeClips(definitionFor(d.beasts.body, 'npc').rig)[d.beasts.doing], d.beasts.body).toBeDefined();
  });
});
describe('the inn by ear', () => {
  it('sings in the evening, close by, and never at noon', () => {
    const at = (share: number) => share * SKY_DAY_MS;
    expect(songAt('briarvale', -15, 108, at(0.95))).toBeGreaterThan(0.5); expect(songAt('briarvale', -15, 108, at(0.5))).toBe(0); expect(songAt('briarvale', 200, -90, at(0.95))).toBe(0); expect(songAt('continent', -15, 108, at(0.95))).toBe(0);
  });
});
