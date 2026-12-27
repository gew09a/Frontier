import { describe, expect, it } from 'vitest';
import { nodeQuests, type WireQuest } from '@frontier/shared';
import { preyDistance } from '../src/ui/logic/prey.ts';
import type { ClientEntity } from '../src/contracts.ts';
import { HINTS, nextStep, type GuideView, type StepId } from '../src/ui/logic/guide.ts';

const cull = nodeQuests('dawnhold', { ruined: false, owner: 'player' }).find((q) => q.kind === 'cull')!;
const supply = nodeQuests('dawnhold', { ruined: false, owner: 'player' }).find((q) => q.kind === 'supply')!;
const quest = (def = cull, status: WireQuest['status'] = 'active'): WireQuest => ({ def, progress: 0, status, goal: null });
const fresh = (): GuideView => ({ walked: 0, log: [], handedIn: 0, kills: 0, foeNear: false, lootNear: false, looted: false, sawMap: false });

describe('first steps', () => {
  it('leads from the first step to the map, one thing at a time', () => {
    const v = fresh(), done = new Set<StepId>(), seen: (StepId | null)[] = [];
    const say = () => { const s = nextStep(v, done); if (s !== seen.at(-1)) seen.push(s); };
    say(); v.walked = 9; say();
    v.log = [quest()]; say();
    v.foeNear = true; say();
    v.kills = 1; say();
    v.lootNear = true; say();
    v.lootNear = false; v.looted = true; say();
    v.log = [quest(cull, 'ready')]; say();
    v.log = []; v.handedIn = 1; say();
    v.sawMap = true; say();
    expect(seen).toEqual(['walk', 'elder', 'find', 'fight', null, 'loot', null, 'return', 'map', null]);
  });

  it('does not talk about raiders to somebody who carries a crate', () => {
    const v = { ...fresh(), walked: 9, log: [quest(supply)] };
    expect(nextStep(v, new Set())).toBeNull();
  });

  it('never repeats a step, whatever happens later', () => {
    const done = new Set<StepId>();
    nextStep({ ...fresh(), walked: 9, log: [quest()], kills: 1 }, done);
    expect(nextStep({ ...fresh(), foeNear: true }, done)).toBeNull();
    expect(done.has('fight')).toBe(true);
  });

  it('only mentions keys it knows how to draw', () => {
    for (const h of Object.values(HINTS)) for (const m of h.text.matchAll(/\{(\w+)\}/g)) expect(['walk', 'turn', 'interact', 'targetNext', 'slots', 'map']).toContain(m[1]);
  });
});

describe('whom the arrow points at', () => {
  const foe = (x: number, level = 1) => ({ x, z: 0, level, hostile: true, state: 'idle' }) as unknown as ClientEntity;
  const me = (level: number) => ({ x: 0, z: 0, level }) as unknown as ClientEntity;
  const pack = [foe(20), foe(23), foe(25)], alone = foe(40), strong = foe(-34, 3), all = [...pack, alone, strong];
  const choice = (level: number) => [...all].sort((a, b) => preyDistance(a, me(level), all) - preyDistance(b, me(level), all))[0];

  it('leads a beginner past the pack to one that stands alone and is no stronger than they are', () => { expect(choice(1)).toBe(alone); });
  it('shows everybody else the nearest', () => { expect(choice(5)).toBe(pack[0]); });
  it('does not count the fallen as friends', () => {
    const last = foe(20), dead = { ...foe(22), state: 'dead' } as ClientEntity;
    expect(preyDistance(last, me(1), [last, dead])).toBe(20);
  });
});
