import { describe, expect, it } from 'vitest';
import { DUNGEONS } from '@frontier/shared';
import { tread, type Tread } from '../../../tests/bots/feet.ts';

/**
 * Wherever feet can get to in the Drowned Abbey, with every jump, hop and dash there is and as many falls as they like: nobody passes both the town and the vines, and
 * nobody gets behind a boss whom he has not met. The searches are coarse (3 m); a finer one is `tread` with a smaller cell.
 */
const DEF = DUNGEONS.drowned_abbey, begin = DEF.gates.filter((g) => g.open).map((g) => g.id), water = (id: string): string[] => DEF.gates.filter((g) => g.id.startsWith(id)).map((g) => g.id);
const VALLEY = new Set(['lodge', 'steps', 'sight', 'hatwalk', 'vines', 'vine_gate', 'town', 'market', 'low_street', 'loft', 'sump']), DOWN = new Set(['vines', 'vine_gate', 'town', 'market', 'low_street', 'loft']);
const go = (open: readonly string[], o: Parameters<typeof tread>[1] = {}): Tread => tread(DEF, { open: new Set([...begin, ...open]), cell: 3, ways: 8, most: 60_000, ...o });
const rooms = (t: Tread): Set<string> => new Set(t.stands.map((s) => s.room));
const none = (t: Tread, ...ids: string[]): void => { for (const id of ids) { const s = t.first(id); expect(s ? `${id}: ${t.way(s).slice(-8).map((q) => `${q.room} ${q.x.toFixed(0)},${q.z.toFixed(0)} ${q.how}`).join(' > ')}` : '').toBe(''); } };
const HARBOUR = ['hythe_gate'], GUDGEON = [...HARBOUR, 'causeway_gate', 'gatehouse_gate'], SCRIVENER = [...GUDGEON, 'night_door', 'great_door'], PRECENTOR = [...SCRIVENER, 'crypt_gate'];

describe('nobody walks past the whole of it', () => {
  it('from the lodge there is no way to the harbour but through the toll-house, and that lies behind the town or the vines', () => {
    const t = go([], { counts: (r) => DOWN.has(r) }), seen = rooms(t);
    for (const r of ['town', 'vines', 'vine_gate', 'low_street']) expect(seen.has(r), r).toBe(true);
    none(t, 'basin', 'causeway', 'halt', 'gatehouse', 'court', 'slip', 'casks', 'cellar', 'kitchen', 'cloister', 'nave', 'rows');
    const wheel = DEF.fixtures.find((f) => f.id === 'windlass')!; expect(wheel.needs).toBe('pack:toll:down');
    // Whatever one drops from: so many metres of streets or terraces are between the lodge and whoever holds the wheel.
    const toll = DEF.packs.find((p) => p.id === 'toll')!, there = t.stands.filter((s) => Math.hypot(s.x - toll.x, s.z - toll.z) < 12 && s.y < 14); expect(there.length).toBeGreaterThan(0); expect(Math.min(...there.map((s) => s.cost))).toBeGreaterThan(60);
  }, 240_000);
  it('past Gudgeon one gets as far as the gatehouse', () => { const t = go(HARBOUR, { from: { x: 81.6, z: 18 }, shut: (r) => VALLEY.has(r) }); expect(rooms(t).has('basin')).toBe(true); none(t, 'court', 'washing', 'slip', 'cloister', 'kitchen', 'casks', 'forecourt'); }, 240_000);
  it('without the Scrivener nobody is on the night bridge, and without either of them nobody in the church or the cellar', () => { const t = go(GUDGEON, { from: { x: 33, z: -37 }, shut: (r) => VALLEY.has(r) }), seen = rooms(t); for (const r of ['court', 'library', 'kitchen', 'forecourt']) expect(seen.has(r), r).toBe(true); none(t, 'light', 'gallery', 'scaffold', 'nave', 'crossing', 'choir', 'cellar', 'casks', 'crypt_stair', 'rows'); }, 240_000);
  it('without the Precentor nobody goes down, without the lake nobody through it, and without the bell nobody to him who rings it', () => {
    const church = { from: { x: -40, z: -88 }, shut: (r: string): boolean => VALLEY.has(r) || r === 'forecourt' || r === 'slype' };
    none(go(SCRIVENER, church), 'rows', 'lake', 'conduit', 'tombs', 'undercroft', 'pit');
    none(go(PRECENTOR, church), 'lake', 'conduit', 'tombs', 'undercroft', 'pit');
    const t = go([...PRECENTOR, ...water('lake_water')], { ...church, done: new Set(['pool:crypt:low']) }); expect(rooms(t).has('tombs')).toBe(true); none(t, 'pit');
  }, 240_000);
});
