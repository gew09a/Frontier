import { BOOKS, CLASS_IDS, MAX_ACTIVE_TALES, MAX_LEVEL, PEOPLE, PLACES, TALES, VALE_TALES, closedDungeon, enderOf, goalCountOf, isLastWord, oneByOne, planOf, worldOf, type ClassId, type PersonId, type RegionId, type TaleDef } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { diffTales, seenFrom, taleLogFrom, type TaleRow } from '../src/db/tales.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { onActivity, type Activity } from '../src/world/realm/activity.ts';
import { installRealLand } from '../src/world/land.ts';
import { requestState } from '../src/sim/ai/types.ts';
import { nearbySafe } from '../src/sim/safe.ts';
import { spawnPlayer } from '../src/sim/world.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { tickZone } from '../src/sim/tick.ts';
import { tellScenes } from '../src/world/realm/scenes.ts';
import { inOrder, play, type Played } from './realmPlay.ts';

beforeAll(() => { installRealLand(); });

/** One quest from the first word to the pay, or what went wrong. */
function tell(g: Played, t: TaleDef, classId: ClassId): string | null {
  const { p } = g;
  if (p.level < t.minLevel) setLevel(g.zone, p, t.minLevel);
  p.inv = { ...p.inv, bag: [] };
  g.meet(t.giver);
  const offer = g.last('talk')?.tales.find((o) => o.id === t.id);
  // Dungeons are played through elsewhere. Here it only counts that nobody is sent to a door that is not there.
  if (t.goals.some((x) => 'inside' in x && x.inside)) { if (closedDungeon(t) && offer) return `is offered, and there is no ${closedDungeon(t)}`; g.p.tales = { ...g.p.tales, done: [...g.p.tales.done, t.id] }; return null; }
  // Outgrown is still to be had; it is only not called out any more.
  if (offer?.status !== 'available' && offer?.status !== 'past') return `${PEOPLE[t.giver].name} does not offer it (${offer?.status ?? 'not a word'})`;
  g.accept(t.id);
  if (!g.wire(t.id)) return `could not be accepted: ${g.notices.at(-1)}`;
  const wrong = g.fulfil(t.id);
  if (wrong) return wrong;
  // The arrow leads to whoever wants to hear about it.
  const who = enderOf(t, classId), at = g.wire(t.id)!.goals[0]!, d = PEOPLE[who];
  if (Math.hypot(at.x - d.x, at.z - d.z) > 1) return `the arrow does not lead to ${d.name}`;
  const { xp, level } = { xp: p.self.xp, level: p.level }, coins = p.inv.coins, bag = p.inv.bag.length;
  g.meet(who);
  g.handIn(t.id);
  if (g.wire(t.id)) return `${d.name} did not take it: ${g.notices.at(-1)}`;
  if (p.inv.coins !== coins + t.rewards.coins) return 'the coins are not right';
  // Whoever is as high as one gets has had all there is of it.
  if (p.self.xp === xp && p.level === level && level < MAX_LEVEL) return 'no experience for it';
  if ((t.rewards.gear || t.rewards.choice?.length) && p.inv.bag.length !== bag + 1) return 'the promised piece is not in the bag';
  return null;
}

describe.each(CLASS_IDS)('briarvale, played by a %s', (classId) => {
  it('can be told from the first quest to the last, out to the people of the next country', () => {
    const g = play('briarvale', classId), order = inOrder('briarvale', classId), wrong: string[] = [];
    expect(order.length).toBe(VALE_TALES.filter((t) => !t.classId || t.classId === classId).length);
    for (const t of order) {
      // The last one is heard at the milestone in Hollowdown: here it only has to be taken, and be ready.
      if (worldOf(enderOf(t, classId)) !== 'briarvale') { g.meet(t.giver); g.accept(t.id); if (g.wire(t.id)?.status !== 'ready') wrong.push(`${t.id}: is not ready to be carried out of the vale`); continue; }
      const w = tell(g, t, classId);
      if (w) { wrong.push(`${t.id}: ${w}`); g.say({ t: 'quest', action: 'abandon', questId: t.id }); g.p.tales = { ...g.p.tales, done: [...g.p.tales.done, t.id] }; }
    }
    expect(wrong).toEqual([]);
    expect(g.zone.faults).toEqual([]);
  }, 300_000);
});

describe.each(BOOKS.map((b, i) => [b.id, CLASS_IDS[i % CLASS_IDS.length]!] as const))('%s, played by a %s', (region, classId) => {
  it('can be told from the first quest to the last, and all its boards worked off', () => {
    const g = play(region, classId), order = inOrder(region, classId), wrong: string[] = [];
    expect(order.length).toBe(BOOKS.find((b) => b.id === region)!.tales.filter((t) => !t.classId || t.classId === classId).length);
    for (const t of order) { const w = tell(g, t, classId); if (w) { wrong.push(`${t.id}: ${w}`); g.say({ t: 'quest', action: 'abandon', questId: t.id }); g.p.tales = { ...g.p.tales, done: [...g.p.tales.done, t.id] }; } }
    expect(wrong).toEqual([]);
    expect(g.zone.faults).toEqual([]);
  }, 300_000);
  it('has something for the other two classes as well', () => {
    for (const c of CLASS_IDS.filter((x) => x !== classId)) {
      const own = BOOKS.find((b) => b.id === region)!.tales.filter((t) => t.classId === c), g = play(region, c), wrong: string[] = [];
      for (const t of own) { g.p.tales = { ...g.p.tales, done: [...new Set([...g.p.tales.done, ...before(t)])] }; const w = tell(g, t, c); if (w) wrong.push(`${t.id}: ${w}`); }
      expect(wrong).toEqual([]);
    }
  }, 200_000);
});
function before(t: TaleDef): string[] { return t.after.flatMap((a) => [...before(TALES[a]!), a]); }

// ── The rules, one by one, on the first region ──────────────────────────────────

const R: RegionId = 'hollowdown', book = BOOKS.find((b) => b.id === R)!;
const having = (what: (t: TaleDef) => boolean): TaleDef => book.tales.find((t) => what(t) && !t.classId)!;
/** Everything before it is done, and it is in the log. */
function ready(t: TaleDef, classId: ClassId = 'warrior'): Played {
  const g = play(R, classId);
  setLevel(g.zone, g.p, Math.max(t.minLevel, t.level));
  g.p.tales = { ...g.p.tales, done: before(t) };
  g.meet(t.giver); g.accept(t.id);
  expect(g.wire(t.id)).toBeDefined();
  return g;
}

describe('work from a board', () => {
  it('is posted again after a while, not at once, and never counts as done for good', () => {
    const t = having((x) => x.repeat !== undefined && x.goals.every((g) => g.t === 'kill' || g.t === 'collect')), g = ready(t);
    expect(g.fulfil(t.id)).toBeNull();
    g.meet(t.giver); g.handIn(t.id);
    expect(g.p.tales.done).not.toContain(t.id);
    expect(g.last('talk')!.tales.find((o) => o.id === t.id)).toMatchObject({ status: 'resting', waitSec: expect.any(Number) });
    expect(g.last('tales')!.resting![t.id]).toBeGreaterThan(t.repeat! * 60 - 30);
    g.accept(t.id);
    expect(g.wire(t.id)).toBeUndefined();
    // Time passes.
    g.p.tales = { ...g.p.tales, resting: { [t.id]: Date.now() - 1 } };
    g.meet(t.giver);
    expect(g.last('talk')!.tales.find((o) => o.id === t.id)!.status).toBe('available');
    g.accept(t.id);
    expect(g.wire(t.id)).toBeDefined();
  });
  it('a board neither turns round nor is a place where quests of the log get lost', () => {
    const board = Object.values(book.people).find((p) => p.board)!, g = play(R, 'mage'), e = g.meet(board.id as PersonId), { yaw } = e.move;
    g.go(PEOPLE[board.id as PersonId].x - 1.2, PEOPLE[board.id as PersonId].z - 0.4); g.say({ t: 'interact', id: e.id });
    expect(e.move.yaw).toBe(yaw);
  });
});

describe('stages', () => {
  it('what comes later does not count before its turn, and the arrow knows', () => {
    const t = having((x) => x.goals.some((g) => (g.stage ?? 0) > 0) && !x.goals.some(isLastWord)), later = t.goals.findIndex((g) => (g.stage ?? 0) > 0), g = ready(t), first = g.wire(t.id)!.goals;
    expect(g.wire(t.id)!.parts[later]).toBe(0);
    // Everything of the first stage, by hand: only then the arrow swings round.
    g.p.tales = { ...g.p.tales, active: g.p.tales.active.map((x) => (x.id === t.id ? { ...x, parts: t.goals.map((q, i) => ((q.stage ?? 0) === 0 && !isLastWord(q) ? goalCountOf(q) : x.parts[i]!)) } : x)) };
    g.run(1200);
    expect(g.wire(t.id)!.goals).not.toEqual(first);
    expect(g.wire(t.id)!.status).toBe('active');
  });
});

describe('a thing to use on somebody', () => {
  it('is only for whom it is meant, only when they are ready for it, and once', () => {
    const t = having((x) => x.goals.some((q) => q.t === 'useOn' && q.when === 'dead')), g = ready(t), { zone, p } = g, have = (): number => g.wire(t.id)!.parts[0]!, goal = t.goals.find((q) => q.t === 'useOn')! as Extract<TaleDef['goals'][number], { t: 'useOn' }>;
    const at = planOf(R)!.places.get(goal.area)!.outline;
    g.go(at.x, at.z);
    let e = [...zone.enemies.values()].find((x) => goal.enemies.includes(x.def.id));
    for (const s of planOf(R)!.spawns) { if (e) break; if (goal.enemies.includes(s.enemy)) { g.go(s.x, s.z + 3); e = [...zone.enemies.values()].find((x) => goal.enemies.includes(x.def.id)); } }
    const wrong = [...zone.enemies.values()].find((x) => !goal.enemies.includes(x.def.id));
    g.go(e!.move.x, e!.move.z + 2);
    g.say({ t: 'tool', tale: t.id, target: e!.id }); expect(have()).toBe(0); expect(g.notices.at(-1)).toMatch(/still moving/);
    if (wrong) { g.run(1000); g.say({ t: 'tool', tale: t.id, target: wrong.id }); expect(have()).toBe(0); }
    e!.hp = 0; e!.state = 'dead';
    g.run(1000); g.say({ t: 'tool', tale: t.id, target: e!.id }); expect(have()).toBe(1);
    g.run(1000); g.say({ t: 'tool', tale: t.id, target: e!.id }); expect(have()).toBe(1);
    g.go(p.move.x + 30, p.move.z); g.say({ t: 'tool', tale: 'tale:none', target: e!.id }); expect(have()).toBe(1);
  });
});

describe('a place to hold and somebody to walk with', () => {
  it('begins, tells everybody who takes part, and is over when they leave; then it can be begun again', () => {
    const t = having((x) => x.goals.some((q) => q.t === 'defend')), g = ready(t), at = g.wire(t.id)!.goals[0]!, goal = t.goals.find((q) => q.t === 'defend')! as Extract<TaleDef['goals'][number], { t: 'defend' }>;
    const begin = (): void => { g.go(at.x + 0.8, at.z); const it = () => [...g.zone.npcs.values()].find((o) => o.thing?.id === goal.thing); for (let i = 0; i < 40 && !it(); i++) g.run(250); const e = it()!; g.say({ t: 'interact', id: e.id }); g.run(e.thing!.ms + 400); };
    begin();
    expect(g.zone.realm!.scenes).toHaveLength(1);
    expect(g.last('scene')).toMatchObject({ tale: t.id, text: expect.any(String), at: { r: expect.any(Number) } });
    g.run(3000);
    expect(g.zone.realm!.scenes[0]!.foes.size).toBeGreaterThan(0); expect(oneByOne([...g.zone.realm!.scenes[0]!.foes].map((id) => g.zone.enemies.get(id)!.def.id))).toHaveLength(1);
    g.go(at.x + 400, at.z);
    g.run(16_000);
    expect(g.zone.realm!.scenes).toEqual([]);
    expect(g.last('scene')).toMatchObject({ tale: t.id, text: null });
    expect(g.wire(t.id)!.parts).toEqual(t.goals.map(() => 0));
    begin();
    expect(g.zone.realm!.scenes).toHaveLength(1);
    // Somebody with the same work comes by, and somebody reconnects: both read at once what the others read.
    g.run(3000);
    const s = g.zone.realm!.scenes[0]!, friend = spawnPlayer(g.zone, 'Friend', 'mage'), told = (): unknown[] => friend.outbox.filter((m) => m.t === 'scene');
    friend.tales = g.p.tales; teleportPlayer(g.zone, friend, at.x + 3, at.z);
    friend.outbox.length = 0; for (let i = 0; i < 12 && told().length === 0; i++) tickZone(g.zone, g.zone.now + 50);
    expect(s.crew.has(friend.id)).toBe(true); expect(told()).toMatchObject([{ tale: t.id, text: s.text }]);
    friend.outbox.length = 0; tellScenes(g.zone, friend); expect(told()).toMatchObject([{ tale: t.id, text: s.text }]);
  });
  it('to somebody alone one of them comes, to two all who are written down, and nobody new comes while he is hurt', () => {
    const several = (q: TaleDef['goals'][number]): boolean => q.t === 'defend' && q.waves.length > 1 && q.waves.some((w) => oneByOne(w).length > 1), t = BOOKS.flatMap((b) => b.tales).find((x) => several(x.goals[0]!))!, goal = t.goals[0] as Extract<TaleDef['goals'][number], { t: 'defend' }>;
    const big = goal.waves.findIndex((w) => oneByOne(w).length > 1);
    for (const n of [1, 2]) {
      const g = play(t.region!, 'warrior'); setLevel(g.zone, g.p, t.level + 1); g.p.tales = { ...g.p.tales, active: [{ id: t.id, parts: t.goals.map(() => 0) }] }; g.run(300);
      const at = g.wire(t.id)!.goals[0]!, thing = () => [...g.zone.npcs.values()].find((o) => o.thing?.id === goal.thing); g.go(at.x + 0.8, at.z); for (let i = 0; i < 40 && !thing(); i++) g.run(250);
      if (n > 1) { const f = spawnPlayer(g.zone, 'Ann', 'mage'); f.tales = g.p.tales; f.god = true; teleportPlayer(g.zone, f, at.x + 2, at.z + 2); }
      if (n === 1) g.p.hp = g.p.stats.maxHp * 0.4;
      g.say({ t: 'interact', id: thing()!.id }); g.run(thing()!.thing!.ms + 2200);
      const s = g.zone.realm!.scenes[0]!, foes = () => [...s.foes].map((id) => g.zone.enemies.get(id)!), over = (): void => { for (const e of foes()) { e.hp = 0; e.state = 'dead'; } };
      // He had a fight on the way here: they let him get his breath first, and he reads that they do.
      if (n === 1) { for (let i = 0; i < 12; i++) { g.p.hp = g.p.stats.maxHp * 0.4; g.run(500); } expect(s.waves).toBe(0); expect(s.text).toMatch(/Not yet/); g.p.hp = g.p.stats.maxHp; for (let i = 0; i < 6 && s.waves === 0; i++) g.run(500); }
      for (let k = 0; k < goal.waves.length; k++) {
        expect(s.waves).toBe(k + 1); if (n === 1) expect(oneByOne(foes().map((e) => e.def.id)), `wave ${k + 1}`).toHaveLength(1); else if (k === big) expect(foes().map((e) => e.def.id)).toEqual(goal.waves[k]);
        if (k + 1 === goal.waves.length) break; over();
        if (n === 1) { for (let i = 0; i < 20; i++) { g.p.hp = g.p.stats.maxHp * 0.3; g.run(500); } expect(s.waves, 'ten seconds later he is still hurt').toBe(k + 1); expect(s.text).toMatch(/quiet/); }
        g.p.hp = g.p.stats.maxHp; for (let i = 0; i < 12 && s.waves === k + 1; i++) g.run(500);
      }
    }
  }, 60_000);
  it('whoever gives up on the way comes to where they are now, and not to where they were', () => {
    const t = having((x) => x.goals.some((q) => q.t === 'escort')), g = ready(t), goal = t.goals.find((q) => q.t === 'escort')! as Extract<TaleDef['goals'][number], { t: 'escort' }>;
    g.p.god = true; const e = g.meet(goal.who); g.say({ t: 'service', npc: e.id, what: 'lead' });
    const s = g.zone.realm!.scenes[0]!, walker = () => g.zone.npcs.get(s.walker!.npc)!, foes = () => [...s.foes].map((id) => g.zone.enemies.get(id)!).filter((o) => o && o.state !== 'dead');
    for (let i = 0; i < 400 && foes().length === 0; i++) { g.go(walker().move.x + 1.5, walker().move.z); g.run(250); }
    const foe = foes()[0]!; expect(foe).toBeDefined();
    // They have gone on without him.
    s.at.x = walker().move.x += 14; g.go(walker().move.x + 1.5, walker().move.z); foe.move.x -= 12; requestState(foe, 'evade');
    g.run(1000); expect(foe.state).toBe('evade');
    for (let i = 0; i < 60 && foe.state !== 'combat'; i++) g.run(250);
    expect(foe.state).toBe('combat'); expect(Math.hypot(foe.move.x - walker().move.x, foe.move.z - walker().move.z)).toBeLessThan(14);
  }, 60_000);
  it('nobody is set upon among the houses, where nothing hostile can follow', () => {
    // Somebody who is brought home to a village.
    const t = having((x) => x.goals.some((q) => q.t === 'escort' && PLACES[q.to].hub)), g = ready(t), goal = t.goals.find((q) => q.t === 'escort')! as Extract<TaleDef['goals'][number], { t: 'escort' }>;
    g.p.god = true; const e = g.meet(goal.who); g.say({ t: 'service', npc: e.id, what: 'lead' });
    const s = g.zone.realm!.scenes[0]!, walker = g.zone.npcs.get(s.walker!.npc)!, met: number[] = [];
    for (let i = 0; i < 1600 && g.zone.realm!.scenes.includes(s) && s.goneAt === null; i++) {
      g.go(walker.move.x + 1.5, walker.move.z); g.run(250);
      const foes = [...s.foes].map((id) => g.zone.enemies.get(id)!).filter((o) => o && o.state !== 'dead'); if (!foes.length) continue;
      met.push(foes.length); expect(nearbySafe(g.zone, walker.move.x, walker.move.z, 18), `${met.length}. time`).toBeUndefined();
      for (const o of foes) { o.hp = 0; o.state = 'dead'; }
    }
    expect(met).toHaveLength(goal.waves.length); expect(nearbySafe(g.zone, walker.move.x, walker.move.z, 0)).toBeDefined();
  }, 120_000);
  it('a wave has somebody for each of those who are there', () => {
    const t = having((x) => x.goals.some((q) => q.t === 'defend' && q.waves[0]!.length === 1)), g = ready(t), at = g.wire(t.id)!.goals[0]!, goal = t.goals.find((q) => q.t === 'defend')! as Extract<TaleDef['goals'][number], { t: 'defend' }>;
    const friends = ['Ann', 'Ben'].map((name, i) => { const f = spawnPlayer(g.zone, name, 'mage'); f.tales = g.p.tales; f.god = true; teleportPlayer(g.zone, f, at.x + 2 + i, at.z + 2); return f; });
    g.go(at.x + 0.8, at.z); const thing = () => [...g.zone.npcs.values()].find((o) => o.thing?.id === goal.thing); for (let i = 0; i < 40 && !thing(); i++) g.run(250);
    g.say({ t: 'interact', id: thing()!.id }); g.run(thing()!.thing!.ms + 2200);
    const s = g.zone.realm!.scenes[0]!; expect(friends.every((f) => s.crew.has(f.id))).toBe(true);
    const first = [...s.foes].map((id) => g.zone.enemies.get(id)!);
    expect(first.map((e) => e.def.id)).toEqual([goal.waves[0]![0], goal.waves[0]![0], goal.waves[0]![0]]);
  });
  it('whoever is walked with waits for company, and is at home again when it fails', () => {
    const t = having((x) => x.goals.some((q) => q.t === 'escort')), g = ready(t), goal = t.goals.find((q) => q.t === 'escort')! as Extract<TaleDef['goals'][number], { t: 'escort' }>, home = PEOPLE[goal.who];
    const e = g.meet(goal.who);
    expect(g.last('talk')!.services).toContain('lead');
    g.say({ t: 'service', npc: e.id, what: 'lead' });
    const walker = g.person(goal.who)!;
    expect(walker.id).not.toBe(e.id);
    // They look for their way first, so many milliseconds of real time in every tick: on a busy machine that takes longer, and nobody has taken a step yet.
    const { walker: w } = g.zone.realm!.scenes[0]!; for (let i = 0; i < 600 && w!.search; i++) g.run(50); expect(w!.search).toBeNull();
    g.run(6000);
    const gone = Math.hypot(walker.move.x - home.x, walker.move.z - home.z);
    expect(gone).toBeGreaterThan(4);
    // The arrow goes where they are by now, and not where they set out from.
    const arrow = g.last('tales')!.log.find((x) => x.id === t.id)!.goals[0]!; expect(Math.hypot(arrow.x - walker.move.x, arrow.z - walker.move.z)).toBeLessThan(7); expect(Math.hypot(arrow.x - home.x, arrow.z - home.z)).toBeGreaterThan(3);
    g.go(walker.move.x + 30, walker.move.z); g.run(2000);
    const { x, z } = walker.move;
    g.run(3000);
    expect(Math.hypot(walker.move.x - x, walker.move.z - z)).toBeLessThan(0.5);
    g.go(home.x + 900, home.z); g.run(20_000);
    expect(g.zone.realm!.scenes).toEqual([]);
    g.meet(goal.who);
    expect(Math.hypot(g.person(goal.who)!.move.x - home.x, g.person(goal.who)!.move.z - home.z)).toBeLessThan(0.5);
  });
});

describe('the log', () => {
  it('has room for so many and no more', () => {
    const g = play(R, 'warrior'), all = book.tales.filter((t) => !t.classId);
    setLevel(g.zone, g.p, 12);
    const mine = all.filter((t) => t.level >= 11), old = all.filter((t) => t.level <= 10), next = mine.slice(MAX_ACTIVE_TALES).find((t) => t.after.length > 0 && t.minLevel <= 12 && !t.page)!;
    const carries = (l: readonly TaleDef[]): void => { g.p.tales = { done: before(next), active: l.map((t) => ({ id: t.id, parts: t.goals.map(() => 0) })) }; };
    const status = (): string | undefined => { g.meet(next.giver); return g.last('talk')!.tales.find((o) => o.id === next.id)?.status; };
    carries(mine.slice(0, MAX_ACTIVE_TALES)); expect(status()).toBe('full');
    g.accept(next.id); expect(g.wire(next.id)).toBeUndefined();
    // What he has outgrown takes up no room, but there is an end to that too.
    carries([...mine.slice(0, MAX_ACTIVE_TALES - 1), ...old.slice(0, 8)]); expect(status()).toBe('available');
    carries([...mine.slice(0, MAX_ACTIVE_TALES - 1), ...old.slice(0, 15), ...mine.slice(-6).filter((t) => t !== next)]); expect(status()).toBe('full');
  });
  it('always has room for the next page of the thread, and for nothing beside it', () => {
    const g = play(R, 'warrior'); setLevel(g.zone, g.p, 12);
    const page = book.tales.find((t) => t.page === 1)!, other = book.tales.filter((t) => !t.classId && !t.page && t.level >= 11), give = (n: number): void => { g.p.tales = { done: before(page), active: other.slice(0, n).map((t) => ({ id: t.id, parts: t.goals.map(() => 0) })) }; g.meet(page.giver); };
    give(MAX_ACTIVE_TALES); expect(g.last('talk')!.tales.find((o) => o.id === page.id)?.status).toBe('available');
    g.accept(page.id); expect(g.wire(page.id)).toBeDefined();
    give(MAX_ACTIVE_TALES * 2); expect(g.last('talk')!.tales.find((o) => o.id === page.id)?.status ?? 'full').toBe('full');
  });
  it('gives nobody the quest of another class', () => {
    const t = book.tales.find((x) => x.classId)!, other = CLASS_IDS.find((c) => c !== t.classId)!, g = play(R, other);
    setLevel(g.zone, g.p, 14); g.p.tales = { ...g.p.tales, done: before(t) };
    g.meet(t.giver);
    expect(g.last('talk')!.tales.map((o) => o.id)).not.toContain(t.id);
    g.accept(t.id);
    expect(g.wire(t.id)).toBeUndefined();
  });
  it('keeps everything in the database and finds it there again, old rows as well', () => {
    const work = book.tales.find((t) => t.repeat)!, long = having((x) => x.goals.length > 1), at = Date.now() + 600_000;
    const log = { done: ['tale:welcome', book.tales[0]!.id], active: [{ id: long.id, parts: long.goals.map(() => 1) }], resting: { [work.id]: at } };
    expect(taleLogFrom(diffTales(null, log).put)).toEqual(log);
    // As migration 007 left them: no column for a date, and only Briarvale.
    const old: TaleRow[] = [{ tale_id: 'tale:welcome', status: 'done', parts: null }, { tale_id: 'tale:boars', status: 'active', parts: [3] }, { tale_id: 'tale:gone', status: 'done', parts: null }];
    expect(taleLogFrom(old)).toEqual({ done: ['tale:welcome'], active: [{ id: 'tale:boars', parts: [3] }] });
    expect(seenFrom(['larkwell', 'nowhere', 'hollowdown:wether_tor'])).toEqual(['larkwell', 'hollowdown:wether_tor']);
  });
});

describe('on the land', () => {
  it('a place is found once, with a little experience for it', () => {
    const g = play(R, 'warrior'), a = [...planOf(R)!.places.values()].find((p) => p.row.levels && !p.hub)!;
    setLevel(g.zone, g.p, 9);
    const { xp } = g.p.self;
    g.go(a.outline.x, a.outline.z); g.run(1200);
    expect(g.p.seen).toContain(a.row.id);
    expect(g.last('places')!.seen).toEqual(g.p.seen);
    expect(g.p.self.xp).toBeGreaterThan(xp);
    expect(PLACES[a.row.id].name).toBe(a.row.name);
  });
  it('a stable takes one to every stone one has touched, its own included', () => {
    const d = Object.values(book.people).find((p) => p.stable)!, g = play(R, 'ranger'), e = g.meet(d.id as PersonId);
    expect(g.last('talk')!.services).toContain('travel');
    g.p.ways = [...new Set([...g.p.ways, 'dawnhold'])];
    g.say({ t: 'service', npc: e.id, what: 'travel' });
    expect(g.last('ways')).toMatchObject({ known: expect.arrayContaining(['dawnhold']) as string[], open: { npc: e.id } });
    const from = { ...g.p.move };
    g.say({ t: 'way', to: 'dawnhold' }); g.run(500);
    expect(Math.hypot(g.p.move.x - from.x, g.p.move.z - from.z)).toBeGreaterThan(500);
  });
  it('tells whoever counts how busy a place is about every quest and every piece of work', () => {
    const heard: Activity[] = [], stop = onActivity((a) => heard.push(a)), t = having((x) => x.goals.every(isLastWord)), g = ready(t), who = enderOf(t, 'warrior');
    g.meet(who); g.handIn(t.id);
    stop();
    expect(heard).toHaveLength(1);
    expect(heard[0]).toMatchObject({ tale: { id: t.id }, repeated: false, xp: t.rewards.xp });
    expect(Math.hypot(heard[0]!.x - PEOPLE[who].x, heard[0]!.z - PEOPLE[who].z)).toBeLessThan(6);
  });
});
