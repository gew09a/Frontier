import * as THREE from 'three';
import { ENEMIES, type EnemyDef } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { FRONT_BEASTS } from '../../shared/src/frontline/gear/beasts.ts';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { theirGround } from '../src/render/frontline/feed.ts';
import { createHerd } from '../src/render/env/vale/herd.ts';
import { BODIES, BY_NAME, beastFor, coat } from '../src/render/models/cast/beasts.ts';
import { KNOWN_CHARACTERS } from '../src/render/characters/registry.ts';

/** Which animal is played by which model (cast/beasts.ts), without any model being here: names, sizes and what a name promises. */
const ALL: Readonly<Record<string, EnemyDef>> = { ...ENEMIES, ...FRONT_BEASTS };
/** Whoever is called that has to look like one of these. */
const CALLED: readonly (readonly [RegExp, readonly string[]])[] = [
  [/\b(Wolf|Hound|Dog)\b/, ['grey_wolf', 'hound']], [/\bBear\b/, ['cave_bear']], [/\b(Boar|Tusker|Sow)\b/, ['boar', 'bristleback']], [/\b(Deer|Stag)\b/, ['stag', 'gore_stag']], [/\bGoat\b/, ['goat']], [/\bBats?\b/, ['giant_bat']], [/\bRat\b/, ['dire_rat']],
  [/\bBeetle\b/, ['horned_beetle']], [/\bSpider\b/, ['cave_spider', 'broodmother']], [/\bScorpion\b/, ['sand_scorpion']], [/\bCrab\b/, ['shore_crab', 'barrel_crab']], [/\bCrow\b/, ['crow']], [/\bTick\b/, ['blood_tick', 'horned_beetle']], [/\bHarpy\b/, ['harpy']], [/\bDrake(ling)?\b/, ['wyvern', 'elder_drake']],
];
describe('who plays the beasts', () => {
  it('names only creatures and bodies there are', () => {
    for (const id of Object.keys(BY_NAME)) expect(ALL, id).toHaveProperty([id]);
    const known = new Set(KNOWN_CHARACTERS); for (const b of Object.keys(BODIES)) expect(known.has(b), b).toBe(true);
  });
  it('nobody is called a bear and looks like something else', () => {
    const wrong: string[] = [];
    for (const [id, e] of Object.entries(ALL)) { const r = beastFor(id, e.body ?? id); if (r) for (const [name, models] of CALLED) if (name.test(e.name) && !models.includes(r.worn[0]!)) wrong.push(`${id} «${e.name}» is played by ${r.worn[0]}`); }
    expect(wrong).toEqual([]);
  });
  it('a coat never covers the painting, but for rare ones', () => {
    for (const [id, r] of Object.entries(BY_NAME)) if (r?.tint) expect(r.tint[1], id).toBeLessThanOrEqual(0.85);
    expect(coat(['#ff0000', 1])![1]).toBeLessThan(0.5); expect(coat(undefined)).toBeUndefined();
  });
  it('keep their size: nobody is much smaller or larger on the ground than the circle the server gives him', () => {
    for (const [id, e] of Object.entries(ALL)) { const r = beastFor(id, e.body ?? id); if (!r) continue; const tall = r.height * (e.scale ?? 1); expect(tall, id).toBeGreaterThan((e.radius ?? 0.5) * 0.8); expect(tall, id).toBeLessThan(9); }
  });
});

describe('small animals on their stage', () => {
  it('are those of the batch as long as nobody has made any', () => {
    const seen: { on: boolean; g: number }[] = [], batch = { addInstance: (g: number) => seen.push({ on: true, g }) - 1, setVisibleAt: (i: number, on: boolean) => { seen[i]!.on = on; return batch as never; }, setGeometryIdAt: (i: number, g: number) => { seen[i]!.g = g; return batch as never; }, setMatrixAt: () => batch as never };
    const herd = createHerd(batch), a = herd.addInstance(3), b = herd.addInstance(4); herd.setVisibleAt(b, false);
    for (const id of [a, b]) { herd.setGeometryIdAt(id, 7); herd.becomes(id, 'rabbit', false); herd.setMatrixAt(id, new THREE.Matrix4()); }
    herd.update(0.1); expect(herd.plays('rabbit')).toBe(false); expect(seen).toEqual([{ on: true, g: 7 }, { on: false, g: 7 }]); expect(herd.object.children).toHaveLength(0);
    herd.setVisibleAt(b, true); herd.update(0.1); expect(seen[1]!.on).toBe(true); herd.dispose();
  });
  it('keep away from what the Empire holds, and come back when it is ours', () => {
    const [home, next] = [FRONT_PLAN.nodes[0]!, FRONT_PLAN.nodes[2]!], held = (ours: readonly string[]) => (id: string) => ({ state: { phase: ours.includes(id) ? 'pacified' : 'enemy' } }) as never;
    expect(theirGround(FRONT_PLAN, held([home.id]), home.x, home.z)).toBe(false); expect(theirGround(FRONT_PLAN, held([home.id]), next.x, next.z)).toBe(true); expect(theirGround(FRONT_PLAN, held([home.id, next.id]), next.x, next.z)).toBe(false);
    for (const c of next.camps) expect(theirGround(FRONT_PLAN, held([home.id]), c.x, c.z)).toBe(true);
  });
});
