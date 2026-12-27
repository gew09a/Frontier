import { BOOKS, GOODS, PEOPLE, PERSON_IDS, PLACES, TALES, TOOL, VENDORS, enderOf, goalCountOf, isLastWord, zoneOfPerson, type TaleDef, type WireTale } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { TaleView } from '../src/contracts.ts';
import type { GameEntity } from '../src/game/State.ts';
import { openTools, toolFor, usedToolOn } from '../src/game/tools.ts';
import { artOfGood, signOfShop } from '../src/ui/logic/goodArt.ts';
import { groupsOf } from '../src/ui/logic/log.ts';
import { peopleOnMap, signOfPerson } from '../src/ui/logic/people.ts';
import { goalLines, isErrand, markOver, openLine, taleNews, taleStatus, taleTask, wantedBy, type TaleLog } from '../src/ui/logic/tales.ts';
import { loadPins, MOST_TRACKED, pin, savePins, settlePins, unpin } from '../src/ui/logic/tracked.ts';
import type { Task } from '../src/ui/tracking.ts';

const all = BOOKS.flatMap((b) => b.tales), find = (what: (t: TaleDef) => boolean): TaleDef => all.find(what)!;
const wire = (d: TaleDef, parts: readonly number[] = d.goals.map(() => 0), status: WireTale['status'] = 'active'): WireTale => ({ id: d.id, status, parts, goals: [{ x: 0, z: 0, r: 4 }] });
const task = (d: TaleDef, status: WireTale['status'] = 'active'): Task => ({ kind: 'tale', t: wire(d, undefined, status), d, id: d.id, name: d.name, ready: status === 'ready', foes: new Set(), things: new Set() });

describe('what stands at the edge of the screen', () => {
  it('has room for five, and the newest pushes the oldest out, but never the one the arrow follows', () => {
    let l: string[] = [];
    for (const id of ['a', 'b', 'c', 'd', 'e']) l = pin(l, id);
    expect(l).toHaveLength(MOST_TRACKED);
    expect(pin(l, 'f')).toEqual(['b', 'c', 'd', 'e', 'f']);
    expect(pin(l, 'f', 'a')).toEqual(['a', 'c', 'd', 'e', 'f']);
    expect(pin(l, 'c')).toEqual(['a', 'b', 'd', 'e', 'c']);
    expect(unpin(l, 'c')).toEqual(['a', 'b', 'd', 'e']);
    expect(settlePins(l, ['b', 'd', 'x'], ['x'], null)).toEqual(['b', 'd', 'x']);
  });
  it('is remembered for each character, and a spoilt memory is no misfortune', () => {
    const kept = new Map<string, string>(), store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } };
    expect(loadPins(store, 'Una')).toBeNull();
    savePins(store, 'Una', ['a', 'b']);
    expect(loadPins(store, 'Una')).toEqual(['a', 'b']);
    expect(loadPins(store, 'Odo')).toBeNull();
    kept.set('frontier.tracked.Una', '{nonsense');
    expect(loadPins(store, 'Una')).toBeNull();
    expect(loadPins(null, 'Una')).toBeNull();
    savePins({ getItem: () => null, setItem: () => { throw new Error('full'); } }, 'Una', ['a']);
  });
});

describe('the log', () => {
  it('goes country by country: here first, then by level, and what is done before the rest', () => {
    const d = all[0]!, vale = TALES['tale:boars']!, later = find((t) => t.region === d.region && t.level > d.level), g = groupsOf([task(vale), task(later), task(d), task(later, 'ready')], 'continent', d.region);
    expect(g.map((x) => x.here)).toEqual([true, false]);
    expect(g[1]!.name).toBe('Briarvale');
    expect(g[0]!.tasks.map((t) => [t.id, t.ready])).toEqual([[later.id, true], [d.id, false], [later.id, false]]);
    expect(groupsOf([task(d), task(vale)], 'briarvale', null)[0]!.name).toBe('Briarvale');
  });
  it('says nothing of what comes later, and counts what is open', () => {
    const d = find((t) => t.goals.some((g) => (g.stage ?? 0) > 0) && !t.goals.some(isLastWord)), lines = goalLines(d), first = d.goals.map((g) => ((g.stage ?? 0) === 0 ? goalCountOf(g) : 0)), i = d.goals.findIndex((g) => (g.stage ?? 0) > 0);
    expect(lines[i]!.later).toBe(true); expect(lines[0]!.later).toBe(false);
    expect(openLine(wire(d), d).label).toBe(d.goals[0]!.label);
    expect(goalLines(d, first)[i]!.later).toBe(false);
    expect(openLine(wire(d, first), d).label).toBe(d.goals[i]!.label);
  });
  it('knows an errand from a quest with somebody to ask on the way', () => {
    for (const d of all) {
      expect(isErrand(d), d.id).toBe(d.goals.every(isLastWord));
      const done = wire(d, d.goals.map(goalCountOf), 'ready');
      expect(taleTask(done, d, 'mage').length, d.id).toBeGreaterThan(0);
      const own = d.goals.findLast(isLastWord)?.label; if (!isErrand(d)) expect(taleTask(done, d, 'mage')).toBe(own ?? `${enderOf(d, 'mage') === d.giver ? 'Return to' : 'Go and see'} ${PEOPLE[enderOf(d, 'mage')].name}`);
      // Whatever is open says what it is about.
      expect(openLine(wire(d), d).label, d.id).toBeTruthy();
    }
  });
  it('marks who and what counts, also for a tool and for a place to hold', () => {
    const tool = find((t) => t.goals.some((g) => g.t === 'useOn' && !g.stage)), hold = find((t) => t.goals.some((g) => g.t === 'defend' && !g.stage));
    const g = tool.goals.find((x) => x.t === 'useOn')! as { enemies: readonly string[] }, h = hold.goals.find((x) => x.t === 'defend')! as { thing: string };
    for (const e of g.enemies) expect(wantedBy(wire(tool), tool).foes.has(e)).toBe(true);
    expect(wantedBy(wire(hold), hold).things.has(h.thing)).toBe(true);
    expect(wantedBy(wire(tool, tool.goals.map(goalCountOf), 'ready'), tool).foes.size).toBe(0);
  });
});

describe('work from a board', () => {
  const d = find((t) => t.repeat !== undefined), me = (o: Partial<TaleLog>): TaleLog => ({ log: [], done: new Set(), ...o });
  it('is news when it is done, rests, and comes back without ever being finished for good', () => {
    const before = me({ log: [wire(d, d.goals.map(goalCountOf), 'ready')] }), now = me({ resting: { [d.id]: 1000 } });
    expect(taleNews(before, now)).toEqual([{ t: 'done', d }]);
    expect(taleNews(before, me({}))).toEqual([]);
    expect(taleStatus({ id: d.id, status: 'ready' }, now, true)).toBe('resting');
    expect(taleStatus({ id: d.id, status: 'ready' }, me({}), true)).toBe('available');
    const known = new Set(d.after);
    expect(markOver(d.giver, me({ resting: Object.fromEntries(all.filter((t) => t.giver === d.giver).map((t) => [t.id, 1])), done: known }), 50, 'mage')).toBe('');
    expect(markOver(d.giver, me({ done: known }), d.level + 1, 'mage')).toBe('offer');
    // Nobody of level fifty is called to a board for beginners. It still hangs there.
    expect(markOver(d.giver, me({ done: known }), 50, 'mage')).not.toBe('offer');
  });
});

describe('a tool on F', () => {
  const d = find((t) => t.goals.some((g) => g.t === 'useOn' && g.when === 'dead')), i = d.goals.findIndex((g) => g.t === 'useOn'), goal = d.goals[i] as Extract<TaleDef['goals'][number], { t: 'useOn' }>;
  const foe = (o: Partial<GameEntity>): GameEntity => ({ id: 1, kind: 'enemy', def: goal.enemies[0]!, state: 'dead', hp: 0, maxHp: 100, ...o }) as GameEntity;
  const log = (parts?: readonly number[]): TaleView => ({ log: [wire(d, parts)], done: new Set() });
  it('is offered over a body it is meant for, near by, once', () => {
    const t = log();
    expect(openTools(t)).toBe(openTools(t));
    expect(toolFor(foe({}), 2, t)).toMatchObject({ tale: d.id });
    expect(toolFor(foe({}), TOOL.reachDead + 1, t)).toBeNull();
    expect(toolFor(foe({ state: 'combat', hp: 50 }), 2, t)).toBeNull();
    expect(toolFor(foe({ def: 'wolf' }), 2, t)).toBeNull();
    expect(toolFor(foe({ kind: 'npc' }), 2, t)).toBeNull();
    expect(toolFor(foe({}), 2, log(d.goals.map(goalCountOf)))).toBeNull();
    usedToolOn(1);
    expect(toolFor(foe({}), 2, log())).toBeNull();
    expect(toolFor(foe({ id: 2 }), 2, log())).not.toBeNull();
  });
  it('or on somebody who is nearly beaten, and not before', () => {
    const w = find((t) => t.goals.some((g) => g.t === 'useOn' && g.when === 'weak')), e = (w.goals.find((g) => g.t === 'useOn') as typeof goal).enemies[0]!, t: TaleView = { log: [wire(w)], done: new Set() };
    expect(toolFor(foe({ id: 9, def: e, state: 'combat', hp: 100 * TOOL.weak }), 5, t)).toMatchObject({ tale: w.id });
    expect(toolFor(foe({ id: 9, def: e, state: 'combat', hp: 60 }), 5, t)).toBeNull();
    expect(toolFor(foe({ id: 9, def: e, state: 'dead' }), 2, t)).toBeNull();
  });
});

describe('pictures and marks', () => {
  const has = (id: string): boolean => ['trout', 'stew', 'bread', 'potion', 'trinket', 'feather', 'paper', 'pelt', 'fang', 'weapons', 'armor', 'general', 'herbs', 'inn'].includes(id);
  it('a good looks like what it is called', () => {
    expect(artOfGood({ id: 'x:a', name: 'Eel Pie', kind: 'food' }, has)).toBe('stew');
    expect(artOfGood({ id: 'x:b', name: 'Torn Letter', kind: 'junk' }, has)).toBe('paper');
    expect(artOfGood({ id: 'x:c', name: 'Harpy Feather', kind: 'junk' }, has)).toBe('feather');
    expect(artOfGood({ id: 'x:d', name: 'Something Nobody Has Thought Of', kind: 'junk' }, has)).toBe('trinket');
    expect(artOfGood({ id: 'bread', name: 'Larkwell Loaf', kind: 'food' }, has)).toBe('bread');
    for (const g of Object.values(GOODS)) expect(has(artOfGood(g, has)) || !g.id.includes(':'), g.id).toBe(true);
  });
  it('every shop has a sign', () => { for (const v of Object.keys(VENDORS) as (keyof typeof VENDORS)[]) expect(signOfShop(v, (id) => !id.includes(':') && id in VENDORS)).not.toMatch(/:/); });
  it('knows people by the country they live in, and only once their place has been found', () => {
    const p = PERSON_IDS.find((id) => zoneOfPerson(id) === 'continent')!, v = { met: new Set<typeof p>(), tales: { log: [], done: new Set<string>() }, level: 10, classId: 'mage' as const };
    expect(peopleOnMap({ ...v, seen: new Set() }, 'continent')).toEqual([]);
    const there = peopleOnMap({ ...v, seen: new Set([PEOPLE[p].area]) }, 'continent');
    expect(there.map((x) => x.id)).toContain(p);
    expect(there.every((x) => PLACES[PEOPLE[x.id].area].zone === 'continent')).toBe(true);
    expect(peopleOnMap({ ...v, seen: new Set([PEOPLE[p].area]) })).toEqual([]);
    const stable = PERSON_IDS.find((id) => PEOPLE[id].stable && !PEOPLE[id].vendor && !PEOPLE[id].inn && !PEOPLE[id].trainer);
    if (stable) expect(signOfPerson(PEOPLE[stable], 'mage')).toBe('travel');
  });
});
