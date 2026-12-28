import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  isTaleReady, onFoot, ruled, ABILITIES, AREAS, BRIARVALE, CONTINENT, isMeant, ENEMIES, FINDS, FIND_KINDS, GOODS, PLACES, TOOL, bookOf, choicesOf, contRoadDistance, regionAt, isRead, placeAt, standOf, INVENTORY_SIZE, LESSONS, NOOKS, PEOPLE, PLAYER_RADIUS, PLAYER_SPEED, RIDE, STEEDS, TALES, VALE_BOUNDS, VENDORS, areaAt, compare, siteById, byStone, siteName, wearProblem, goalOpen, lessonState, lineOfSightBlocked, endOf, enderOf, roomTaken, taleGifts, valeRoadDistance, type AreaId, type Bounds, type ClassId, type HoldId, type PlaceId, type RegionId, type ZoneDef, type CollisionWorld, type EnemyId, type PersonId, type ServerMsg, type TaleDef, type TaleId, type TaleGoal, type WireTale, CAVES, UNDER_M, sheetOf, trueDx, trueX, getsUp, isWall, spotOf,
} from '@frontier/shared';
import { isClear } from '../../packages/server/src/sim/ai/steering.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { recalcStats, setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { beforeStone, takeWay } from '../../packages/server/src/world/aldermark/ways.ts';
import { castOf, extrasOf, runningPieces } from '../../packages/server/src/world/vale/pieces.ts';
import { ramOf } from '../../packages/server/src/world/realm/pieces/tuesday.ts';
import { makeReady } from '../../packages/server/src/dev/ready.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { changePurse } from '../../packages/server/src/world/purse.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { freeHold } from '../../packages/server/src/world/war/war.ts';
import { isThereFor, talesAt } from '../../packages/server/src/world/vale/tales.ts';
import { refreshBuild, taughtTo } from '../../packages/server/src/world/talents.ts';
import { nextOffer, openPage, waitsForFriends } from '../../packages/client/src/ui/logic/tales.ts';
import { createArena, type Arena, type SimPlayer } from './arena.ts';
import { PLAY, type Skill } from './rotations.ts';
import { CRAFT_NODES, GATHER_MS, cutsFor, hideOf, isGrown, materialOf, patternOf, TRADES, type CraftNode } from '@frontier/shared/crafts';
import { canSkin } from '../../packages/server/src/world/crafts/gather.ts';

/**
 * The first hour in Briarvale, played through by somebody who walks, reads, fights, loots, rests and learns
 * in real time, and does whatever errand is nearest. Prints what each minute was spent on, what was new in
 * it, and where nothing was. Run: npx tsx tests/bots/valeHour.ts [class] [minutes] [--gaps] [--deaths] [--horse] [--alone] [--seed=1]
 * An evening that goes on elsewhere: --save=<file> writes down what he is at the end, and --land=hollowdown --as=<file> gets off the coach with it.
 * One who has been in a country for a while begins beside somebody he knows: --from=elderwood:mab
 * Two together, the second beside the first: --with=mage. Only until he has grown: --until=12. For the tables of several runs (hourTable.ts): --json=<file> writes down what the minutes are made of.
 * Only one place: --at=206,-158 --level=6 --done=barrows,north sets him down there, dressed for his level, with those quests behind him
 */
const WORDS_A_SECOND = 4.5, /** Finding the button, closing the window. */ CLICK_MS = 1200, /** Looking up where to go next. */ THINK_MS = 1800;
/** Not a master: sees things a moment late, and does get out of most of them. */
const PERSON: Skill = { dodge: true, interrupt: true, reactionMs: 600 };
const REST_AT = 0.6, RESTED = 0.85;
/** Two together: so near the second stays, so far off is still beside the first, and so long he waits for the other. */
const BESIDE_M = 14, WITHIN_M = 45, WAITS_MS = 60_000;
/** After two defeats he does something else, for so long, or until he has grown. */
const AGAIN_MS = 360_000;
const REACH: Record<ClassId, number> = { warrior: 9, mage: 18, ranger: 20 };

export type What = 'walk' | 'fight' | 'read' | 'rest' | 'work' | 'idle' | 'dead';
export type NewKind = 'place' | 'foe' | 'person' | 'quest' | 'done' | 'gear' | 'skill' | 'level' | 'event';
export interface New { at: number; kind: NewKind; what: string }
export interface Hour {
  /** With --horse. */ rides?: number; thrown?: number;
  classId: ClassId; news: New[]; spent: Record<What, number>[]; levels: { level: number; at: number }[]; where: string[]; empty: number[]; deaths: number; done: string[]; xp: Record<string, number>; coins: number; kills: number; /** Where he fell, at what level, beside whom, and whether it was in a hold of the Host. */ falls: { at: number; level: number; where: string; by: string; hold: boolean }[]; /** Everything he was offered, and for whom it was meant. */ offers: { at: number; level: number; id: string; meant: number; page?: number }[]; /** What nobody ordered: the events of the open country, from the moment they begin. */ happened: { at: number; what: string }[]; /** Walks with nobody and nothing near, over half a minute: when it began, seconds, where it ended. */ bare: { at: number; s: number; x: number; z: number }[]; /** Most that ever stood in his log and counted. */ fullest: number; minutes: number; /** Of all the reading, what was words. */ wordsMs: number; /** What the standing before windows is made of, in milliseconds. */ window: Record<string, number>;
}

interface Spot { x: number; z: number }
const dist = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

// ── The way ─────────────────────────────────────────────────────────────────────

/** Where the hour is played: the vale from its first minute, or a country of the continent from the level at which one comes to it. */
export interface Country { /** Which of the sixteen; none is the vale. */ id?: RegionId; zone: ZoneDef; start: 'briarvale' | 'continent'; bounds: Bounds; cell: number; road(x: number, z: number): number; /** Who has got here. */ level: number; from?: Spot; /** Quests behind him already. */ done?: readonly TaleId[]; /** Somebody who has played an evening somewhere else, just as he was at the end of it. */ as?: Saved }
/** What one takes along from one country into the next. */
export interface Saved { level: number; xp: number; tales: PlayerEntity['tales']; inv: PlayerEntity['inv']; skills: PlayerEntity['skills']; finds: PlayerEntity['finds'] }
const VALE: Country = { zone: BRIARVALE, start: 'briarvale', bounds: VALE_BOUNDS, cell: 1.6, road: valeRoadDistance, level: 1 };
export function countryOf(id: RegionId, level: number): Country {
  // Without it everything stands on the stand-in land of the tests, in other places than in the game.
  installRealLand();
  const book = bookOf(id)!, at = [...Object.keys(book.places).map((k) => PLACES[k as PlaceId]), ...Object.values(PEOPLE).filter((o) => o.id.startsWith(`${id}:`))].filter((o) => sheetOf(o.x) === 0), leads = (o: TaleDef): number => (o.after.length === 0 ? book.tales.filter((q) => q.after.includes(o.id)).length : -1), first = [...book.tales].sort((x, y) => leads(y) - leads(x))[0]!, who = PEOPLE[first.giver], m = 220;
  return { id, zone: CONTINENT, start: 'continent', cell: 1.6, road: contRoadDistance, level, from: { x: who.x + 2.2, z: who.z + 2.2 }, bounds: { minX: Math.min(...at.map((o) => o.x)) - m, maxX: Math.max(...at.map((o) => o.x)) + m, minZ: Math.min(...at.map((o) => o.z)) - m, maxZ: Math.max(...at.map((o) => o.z)) + m } };
}
/** Roads are what one follows when one can see them; in Briarvale nobody lies in wait beside them. */
const ROAD = 0.6;
/** So far round the camp of somebody with a name: he has a tower and tents, and one sees them from further off than that. */
const CAMP_M = 26;
const between = (o: Spot, a: Spot, b: Spot): number => { const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(o.x - a.x - dx * k, o.z - a.z - dz * k); };
/** What the way along the edge of a wall costs him, and how near is too near. */
const BRINK = 5, BESIDE = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]] as const;
/** One sees it glow, and goes round it. */
const glows = (world: CollisionWorld, x: number, z: number): boolean => world.water?.(x, z)?.kind === 'lava';
export class Ways {
  private readonly W: number; private readonly CELL: number; private readonly size: number;
  private readonly free: Int8Array;
  private readonly cost: Float32Array;
  constructor(private readonly world: CollisionWorld, private readonly land: Country) {
    const { bounds: b, cell } = land;
    this.CELL = cell; this.W = Math.ceil((b.maxX - b.minX) / cell) + 1; this.size = this.W * (Math.ceil((b.maxZ - b.minZ) / cell) + 1);
    this.free = new Int8Array(this.size); this.cost = new Float32Array(this.size);
  }
  private at(k: number): Spot { const { W, CELL, land: { bounds } } = this; return { x: bounds.minX + (k % W) * CELL, z: bounds.minZ + Math.floor(k / W) * CELL }; }
  private key(p: Spot): number { const { W, CELL, land: { bounds } } = this; return Math.round((p.x - bounds.minX) / CELL) + Math.round((p.z - bounds.minZ) / CELL) * W; }
  private open(k: number): boolean {
    if (this.free[k] === 0) { const p = this.at(k); this.free[k] = isClear(this.world, p.x, p.z, PLAYER_RADIUS + 0.15) && !glows(this.world, p.x, p.z) && !isWall(this.world, p.x, p.z) ? 1 : 2; this.cost[k] = (this.land.road(p.x, p.z) < 2.5 ? ROAD : 1) * (this.brink(p.x, p.z) ? BRINK : 1); }
    return this.free[k] === 1;
  }
  /** A step beside this the ground is a wall: one slides down it, and stands at its foot again. Only where there is no other way. */
  private brink(x: number, z: number): boolean { return BESIDE.some(([a, b]) => isWall(this.world, x + a, z + b)); }
  /** Camps with somebody in them whom one had better not meet, and the holds of the Host, as the arrow has it: round them, if there is a way round. */
  keepOff: (Spot & { /** So far; a camp, if nothing is said. */ r?: number })[] = [];
  /** Somebody has tried, and could not get through here. */
  private readonly barred = new Set<number>();
  shut(p: Spot): void { const { W } = this, k = this.key(p); for (const n of [k, k + 1, k - 1, k + W, k - W]) if (n >= 0 && n < this.size) { this.open(n); if (this.free[n] === 1) this.barred.add(n); this.free[n] = 2; } }
  /** Whoever has barred every way out for himself was wrong about one of them. */
  private unbar(): boolean { if (this.barred.size === 0) return false; for (const n of this.barred) this.free[n] = 1; this.barred.clear(); return true; }
  find(from: Spot, to: Spot, reach: number): Spot[] | null { return this.search(from, to, reach) ?? (this.unbar() ? this.search(from, to, reach) : null); }
  /** Can one walk up there? Down always. By the rule of the feet themselves: a wall is asked of the ground, and nobody gets up one at a slant. */
  private climbs(a: Spot, b: Spot): boolean { return getsUp(this.world, a.x, a.z, b.x, b.z, 0.86); }
  straight(a: Spot, b: Spot): boolean {
    if (!this.climbs(a, b)) return false;
    const n = Math.ceil(dist(a, b) / 0.5);
    for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!isClear(this.world, x, z, PLAYER_RADIUS + 0.1) || glows(this.world, x, z) || (i < n && this.brink(x, z))) return false; }
    return true;
  }
  /** Whether whoever stands there is shut in: asked from the goal outwards, against the way of the feet, and only so far. Otherwise the whole country is searched for a way that there is not. */
  shutIn(from: Spot, to: Spot, reach: number): boolean {
    const { W, CELL, size } = this, near = Math.max(reach, CELL), home = this.key(from), seen = new Set<number>(), todo: number[] = [], r = Math.ceil(near / CELL), at = this.key(to);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const n = at + i + j * W; if (n >= 0 && n < size && dist(this.at(n), to) <= near && (n === home || this.open(n))) { seen.add(n); todo.push(n); } }
    for (let i = 0; i < todo.length; i++) {
      const k = todo[i]!; if (k === home || todo.length > 6000) return false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const n = k + dx + dz * W; if (n >= 0 && n < size && !seen.has(n) && (n === home || this.open(n)) && this.climbs(this.at(n), this.at(k))) { seen.add(n); todo.push(n); } }
    }
    return true;
  }
  private search(from: Spot, to: Spot, reach: number): Spot[] | null {
    const { W, CELL, size } = this;
    if (dist(from, to) < 40 && !this.keepOff.some((o) => between(o, from, to) < (o.r ?? CAMP_M) && dist(o, to) > (o.r ?? CAMP_M)) && this.straight(from, to)) return [to];
    if (this.shutIn(from, to, reach)) return null;
    const g = new Map<number, number>(), via = new Map<number, number>(), heap: [number, number][] = [];
    const push = (f: number, k: number): void => { let i = heap.push([f, k]) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p]![0] <= f) break; heap[i] = heap[p]!; i = p; } heap[i] = [f, k]; };
    const pop = (): [number, number] => { const top = heap[0]!, end = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1]![0] < heap[c]![0]) c++; if (heap[c]![0] >= end[0]) break; heap[i] = heap[c]!; i = c; } heap[i] = end; } return top; };
    const start = this.key(from), shut = new Set<number>(), off = this.keepOff.filter((o) => dist(o, to) > (o.r ?? CAMP_M));
    g.set(start, 0); push(0, start);
    while (heap.length) {
      const [, k] = pop(), p = this.at(k);
      if (shut.has(k)) continue;
      shut.add(k);
      if (dist(p, to) <= Math.max(reach, CELL)) {
        const cells: Spot[] = []; for (let n: number | undefined = k; n !== undefined && n !== start; n = via.get(n)) cells.unshift(this.at(n));
        const out: Spot[] = []; let i = -1;
        while (i < cells.length - 1) { const at = i < 0 ? from : cells[i]!; let far = i + 1; for (let m = Math.min(cells.length - 1, i + 14); m > i + 1; m--) if (this.straight(at, cells[m]!)) { far = m; break; } out.push(cells[far]!); i = far; }
        return [...out, to];
      }
      for (const [dx, dz, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]] as const) {
        const n = k + dx + dz * W;
        if (n < 0 || n >= size || shut.has(n) || !this.open(n)) continue;
        const cost = g.get(k)! + c * CELL * this.cost[n]! * (off.length > 0 && off.some((o) => dist(o, this.at(n)) < (o.r ?? CAMP_M)) ? 8 : 1);
        if (cost >= (g.get(n) ?? Infinity)) continue;
        if (!this.climbs(p, this.at(n))) continue;
        g.set(n, cost); via.set(n, k); push(cost + dist(this.at(n), to) * ROAD, n);
      }
    }
    return null;
  }
}

// ── The player ──────────────────────────────────────────────────────────────────

type Step = Generator<What, void, void>;
/** What a draught costs, roughly. */
const itemlessPrice = GOODS.potion!.price;
const words = (t: string): number => t.split(/\s+/).length;

/** Somebody in the middle of his evening. */
interface Life {
  readonly p: PlayerEntity; readonly out: Hour;
  /** One tick of it. True: that was all. */
  tick(): boolean; end(): Hour;
  /** Whoever has him at the throat. */
  attackers(): EnemyEntity[];
  /** Has he something to see to here, before one goes on? */
  hasMore(): boolean;
}
export function playHour(classId: ClassId, minutes: number, seed = 1, log: (t: string) => void = () => {}, land: Country = VALE, atTheEnd?: (o: Saved) => void, until = Infinity): Hour {
  const a = createArena(land.zone, seed, { start: land.start }), h = beginHour(a, classId, minutes, log, land, atTheEnd, until);
  a.run(minutes * 60_000, h.tick);
  return h.end();
}
/**
 * Two of one party, as children play it: the first goes where the arrow sends him, the second stays with him, does what there is to do beside him
 * and lends a hand; and nobody goes on while the other still has something to see to. `apart`: per quest, how long the one was through with it and the other not.
 */
export function playPair(classes: readonly [ClassId, ClassId], minutes: number, seed = 1, log: (t: string) => void = () => {}, land: Country = VALE, until = Infinity): { hours: [Hour, Hour]; apart: { id: string; s: number; who: string }[]; far: number[] } {
  const a = createArena(land.zone, seed, { start: land.start }), apart = new Map<string, { s: number; who: string }>(), far: number[] = [];
  const one: Life = beginHour(a, classes[0], minutes, (t) => log(`1 ${t}`), land, undefined, until, { it: () => two, leads: true }), two: Life = beginHour(a, classes[1], minutes, (t) => log(`2 ${t}`), land, undefined, until, { it: () => one, leads: false });
  partyCommand(a.world, one.p, { k: 'invite', name: two.p.name }); partyCommand(a.world, two.p, { k: 'accept' });
  const both = [one, two] as const; let n = 0;
  a.run(minutes * 60_000, () => {
    if (n++ % 20 === 0) {
      far.push(Math.round(dist(one.p.move, two.p.move)));
      for (const [h, o] of [[one, two], [two, one]] as const) for (const t of h.p.tales.active) {
        const q = o.p.tales.active.find((x) => x.id === t.id), d = TALES[t.id]!;
        if (q && isTaleReady(d, t.parts) && !isTaleReady(d, q.parts)) { const l = apart.get(t.id) ?? { s: 0, who: o.p.classId }; l.s++; apart.set(t.id, l); }
      }
    }
    return both.map((h) => h.tick()).every(Boolean);
  });
  return { hours: [one.end(), two.end()], apart: [...apart].map(([id, l]) => ({ id, ...l })).sort((x, y) => y.s - x.s), far };
}
function beginHour(a: Arena, classId: ClassId, minutes: number, log: (t: string) => void, land: Country, atTheEnd: ((o: Saved) => void) | undefined, until: number, mate?: { it(): Life; leads: boolean }): Life {
  const onHorse = process.argv.includes('--horse'), alone = process.argv.includes('--alone') && !mate;
  const s: SimPlayer = a.join(classId, land.from?.x, land.from?.z), { p } = s, zone = a.zone, above = new Ways(zone.collision, land);
  /** Down in a cave he has another map in his hand: the same place, twelve kilometres further east (docs/CAVES.md). */
  let ways = above, under: Ways | null = null;
  const mapFor = (): void => { ways = sheetOf(p.move.x) === 0 ? above : under ??= new Ways(zone.collision, { ...land, cell: 0.8, road: () => Infinity, bounds: { minX: land.bounds.minX + UNDER_M, maxX: land.bounds.maxX + UNDER_M, minZ: land.bounds.minZ, maxZ: land.bounds.maxZ } }); };
  // Getting ready sends one off to one's country; from there to the person with whom it begins.
  if (land.level > 1) { makeReady(a.world, p, land.level, undefined, !!land.from); /* Without a place of his own that takes him to the country's town first. Nobody there has seen him, and he has not seen it. */ if (land.as) p.level = 1; a.run(5000); if (land.from) p.ways = []; }
  if (land.done) p.tales = { active: [], done: [...land.done] };
  if (land.as) { const o = land.as; setLevel(zone, p, o.level); Object.assign(p, { tales: o.tales, inv: o.inv, skills: o.skills, finds: o.finds }); p.self.xp = o.xp; refreshBuild(p); recalcStats(p); }
  if (land.from) { teleportPlayer(zone, p, land.from.x, land.from.z); a.run(3000); }
  const began = a.now;
  const now = (): number => a.now - began;
  const out: Hour = { classId, news: [], spent: [], levels: [{ level: land.level, at: 0 }], where: [], empty: [], deaths: 0, done: [], xp: {}, coins: 0, kills: 0, falls: [], offers: [], happened: [], bare: [], fullest: 0, minutes, wordsMs: 0, window: {} };
  const seen = new Set<string>(), hopeless = new Map<string, number>(), /** Where one has died, at what level: twice is enough for now. */ beaten = new Map<string, { level: number; n: number; at: number }>();
  const news = (kind: NewKind, what: string, once = true): void => { if (once) { if (seen.has(`${kind}:${what}`)) return; seen.add(`${kind}:${what}`); } out.news.push({ at: now(), kind, what }); log(`${clock(now())}  L${p.level}  ${kind.padEnd(7)} ${what}`); };
  let tales: Extract<ServerMsg, { t: 'tales' }> | null = null;
  const wire = (id: string): WireTale | undefined => tales?.log.find((t) => t.id === id);
  const gone = (e: EnemyEntity): boolean => e.state === 'dead';
  const far = (e: { move: Spot }): number => dist(e.move, p.move);
  const person = (id: PersonId): NpcEntity | undefined => [...zone.npcs.values()].find((e) => e.person?.id === id);

  // ── What one hears of the server ──
  /** Something is going on here, for everybody. */
  let piece: { x: number; z: number; r: number } | null = null, heard = 0, heardAt = 0;
  const listen = (): void => {
    for (; heard < s.messages.length; heard++) { const m = s.messages[heard]!; if (m.t === 'tales') { tales = m; /* In the first moment he is not yet what he will be, and then nothing is outgrown. */ if (p.level >= land.level) out.fullest = Math.max(out.fullest, roomTaken(m.log, p.level)); } else if (m.t === 'scene') { if (m.text === null && m.tale.startsWith('piece:')) piece = null; else if (m.title) { piece = m.text === null || m.end ? null : { x: m.at!.x, z: m.at!.z, r: m.at!.r }; if (m.end) news('event', `${m.title}: ${m.text} (${m.end})`, false); else { if (!seen.has(`event:${m.title}`)) out.happened.push({ at: now(), what: m.title }); news('event', m.title); } } else if (m.text) news('event', `${TALES[m.tale]?.name}: ${m.text}`); } }
    s.messages.length = heard = 0;
    for (const e of a.log) {
      if (e.t <= heardAt) continue;
      if (e.e === 'xp') { out.xp[e.reason] = (out.xp[e.reason] ?? 0) + e.amt; if (e.reason === 'kill') out.kills++; }
      else if (e.e === 'level' && e.id === p.id) { out.levels.push({ level: e.lvl, at: now() }); news('level', `level ${e.lvl}`); }
      else if (e.e === 'discovered') news('place', PLACES[e.area]?.name ?? e.area);
      else if (e.e === 'nook') news('place', NOOKS.find((n) => n.id === e.id)?.title ?? e.id);
      else if (e.e === 'learned') news('skill', `${ABILITIES[e.abil]?.name} ${e.rank}`);
    }
    heardAt = a.log.at(-1)?.t ?? heardAt;
    for (let i = a.log.length - 1; i >= 0; i--) if (a.now - a.log[i]!.t > 6000) { (a.log as unknown[]).splice(0, i + 1); break; }
    for (const e of zone.enemies.values()) if (e.state !== 'dead' && far(e) < 32) news('foe', e.def.name);
    for (const e of zone.npcs.values()) if (e.person && far(e) < 14 && isThereFor(p, e.person)) news('person', e.person.name);
  };

  // ── Small things ──
  /** Every word one is shown, at the pace of somebody who does read it. Counted apart from the buttons: a shorter text helps against the one and not against the other. */
  function* reads(part: string, ...texts: (string | undefined)[]): Step { const ms = (texts.reduce((n, t) => n + (t ? words(t) : 0), 0) / WORDS_A_SECOND) * 1000; out.wordsMs += ms; yield* stands(ms, part); }
  /** Before a window, over this. */
  function* stands(ms: number, part: string): Step { out.window[part] = (out.window[part] ?? 0) + ms; yield* wait(ms, 'read'); }
  function* wait(ms: number, what: What): Step { const until = a.now + ms; s.halt(); while (a.now < until) yield what; }
  /** Those one cannot get at from where one is. */
  // Whom he has given up; and in a country of walls whoever stands on a ledge no feet get to. Anybody sees that, and looks for another goat.
  const gaveUp = new WeakSet<EnemyEntity>(), feet = land.id && ruled(land.id) ? onFoot(land.id) : null, where = new WeakMap<EnemyEntity, Spot & { no: boolean }>();
  const onLedge = (e: EnemyEntity): boolean => { if (!feet || sheetOf(e.move.x) !== 0) return false; const w = where.get(e); if (w && dist(w, e.move) < 3) return w.no; const no = regionAt(e.move.x, e.move.z) === land.id && !feet.reach(e.move.x, e.move.z, 2.5); where.set(e, { x: e.move.x, z: e.move.z, no }); return no; };
  const never = { add: (e: EnemyEntity): void => { gaveUp.add(e); }, has: (e: EnemyEntity): boolean => gaveUp.has(e) || onLedge(e) };
  /** Somebody with a skull beside the name, too close to this spot for comfort. */
  const boss = (at: Spot, r = 24): boolean => [...zone.enemies.values()].some((e) => e.state !== 'dead' && e.def.rank !== 'normal' && p.level < e.level + 2 && dist(e.home, at) < r);
  const attackers = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.state === 'combat' && e.target === p.id && far(e) < 40 && !(never.has(e) && far(e) > 5)).sort((x, y) => far(x) - far(y));

  let story = (): string => '';
  function* fight(first: EnemyEntity | null): Step {
    let foe = first;
    const from = a.now, down = new Set<EnemyEntity>(), tried = new Map<EnemyEntity, number>();
    // For whoever asks afterwards how it came to this: how fit one went in, and who joined when.
    const hp0 = Math.round((p.hp / p.stats.maxHp) * 100), met = new Map<EnemyEntity, number>(), potions = p.inv.goods.potion ?? 0; let most = 0;
    story = () => `began at ${hp0}%, ${((a.now - from) / 1000).toFixed(0)} s, most at once ${most}, potions ${potions}: ${[...met].map(([e, at]) => `${e.def.name} ${e.level} after ${((at - from) / 1000).toFixed(0)} s ${e.state === 'dead' ? 'dead' : `${Math.round((100 * e.hp) / e.stats.maxHp)}%`}`).join(', ')}`;
    for (;;) {
      if (p.state === 'dead') { yield* die(); return; }
      if (foe && (foe.state === 'dead' || !zone.enemies.has(foe.id))) { down.add(foe); foe = null; }
      const near = attackers(); most = Math.max(most, near.length); for (const e of near) if (!met.has(e)) met.set(e, a.now);
      if (!foe || (near.length > 0 && (foe.state !== 'combat' || far(foe) > REACH[classId] + 4))) foe = near.sort((x, y) => x.hp - y.hp)[0] ?? null;
      if (!foe) break;
      // Whoever stands before one is hit first; nobody waits for the bowman while a sword is out.
      if (far(foe) > REACH[classId]) { const close = near.filter((o) => far(o) <= REACH[classId] - 1).sort((x, y) => x.hp - y.hp)[0]; if (close) foe = close; }
      if (a.now - from > 60_000 && (a.now - from) % 20_000 < 50) log(`${clock(now())}  long fight with ${foe.def.name}: ${foe.state}, ${Math.round((foe.hp / foe.stats.maxHp) * 100)}% left, ${far(foe).toFixed(1)} m, targets ${foe.target === p.id ? 'me' : foe.target}, at ${foe.move.x.toFixed(0)},${foe.move.z.toFixed(0)}, me ${p.move.x.toFixed(0)},${p.move.z.toFixed(0)}, ${near.length} on me, hp ${Math.round((p.hp / p.stats.maxHp) * 100)}%`);
      if (a.now - from > 150_000) break;
      if (p.hp < p.stats.maxHp * 0.38 && (p.inv.goods.potion ?? 0) > 0 && a.now % 1000 < 50) s.do({ t: 'useGood', id: 'potion' });
      const at = foe;
      // Somebody behind a wall or up on a rock, whom nobody has touched for a quarter of a minute, is left alone. It comes before anything that tries again.
      if (a.now - (tried.get(at) ?? tried.set(at, a.now).get(at)!) > 15_000 && at.hp >= at.stats.maxHp && at.target !== p.id) { never.add(at); /* And he lowers his weapon: whoever goes on shooting at somebody who does not mind it never comes to rest. */ s.do({ t: 'auto', on: false }); s.do({ t: 'target', id: null }); log(`${clock(now())}  nobody gets at ${at.def.name} at ${at.move.x.toFixed(0)}, ${at.move.z.toFixed(0)}`); foe = null; if (attackers().length === 0) break; continue; }
      if (far(at) > REACH[classId] && !p.casting) { yield* approach(at, REACH[classId] - 1); if ((p.state as string) !== 'dead' && far(at) > REACH[classId] + 6) { foe = null; if (attackers().length === 0) break; } yield 'fight'; continue; }
      // A tree between us, or the edge of a pit: nobody shoots at what they cannot see.
      if (classId !== 'warrior' && !p.casting && lineOfSightBlocked(zone.collision, p.move.x, p.move.z, at.move.x, at.move.z)) {
        // Whoever does stand in sight is hit meanwhile.
        const seen = near.filter((o) => far(o) <= REACH[classId] && !lineOfSightBlocked(zone.collision, p.move.x, p.move.z, o.move.x, o.move.z)).sort((x, y) => x.hp - y.hp)[0];
        if (seen) { foe = seen; continue; }
        if (near.some((o) => o !== at)) { s.input.yaw = Math.atan2(at.move.x - p.move.x, at.move.z - p.move.z); s.walkTo(at.move.x, at.move.z); yield 'walk'; continue; }
        yield* approach(at, far(at) < 5 ? 0.9 : Math.max(3, far(at) - 4)); yield 'fight'; continue; }
      // Round the fence, not into it.
      if (classId === 'warrior' && far(at) > 3 && !p.casting && !ways.straight(p.move, at.move)) { yield* approach(at, 2.6); yield 'fight'; continue; }
      PLAY[classId](a, s, { target: () => at }, PERSON);
      yield 'fight';
    }
    s.halt();
    for (const e of down) if (e.loot?.has(p.id)) { yield* go(e.move, 2.6, 'walk', false); s.do({ t: 'loot', id: e.id }); yield* wait(600, 'work'); }
    yield* wear();
    yield* rest();
  }
  function* rest(): Step {
    // Whoever lives by spells sits down when there are none left as well.
    const spent = (share: number): boolean => classId === 'mage' && p.self.res < p.self.mres * share;
    if (p.state === 'dead' || (p.hp >= p.stats.maxHp * REST_AT && !spent(0.25)) || attackers().length > 0) return;
    const food = ['stew', 'bread'].find((g) => (p.inv.goods[g as 'bread'] ?? 0) > 0);
    if (food) s.do({ t: 'useGood', id: food });
    s.halt();
    const from = a.now; let told = false;
    while ((p.hp < p.stats.maxHp * RESTED || spent(RESTED)) && (p.state as string) !== 'dead') {
      if (attackers().length > 0) { yield* fight(null); return; }
      // Nobody needs that long. Something keeps him from it, and whoever reads this wants to know what.
      if (!told && a.now - from > 90_000) { told = true; log(`${clock(now())}  no rest: ${p.hp.toFixed(0)} of ${p.stats.maxHp}, ${p.self.combat ? 'fighting' : 'at peace'}, last struck ${((a.now - p.lastCombatAt) / 1000).toFixed(0)} s ago, ${p.activeAuras.map((q) => q.def.id).join(' ')}, ${[...zone.enemies.values()].filter((e) => e.threat.entries.has(p.id)).map((e) => `${e.def.id} ${e.state} ${far(e).toFixed(0)} m`).join(', ')}`); }
      yield 'rest';
    }
  }
  /** Where he has stood for how long, in the middle of a fight. */
  let stood: Spot = { x: 0, z: 0 }, stoodAt = 0;
  /** No way to him that one can see, and when that was. */
  const noWay = new WeakMap<EnemyEntity, number>();
  function* approach(e: EnemyEntity, reach: number): Step {
    // With somebody else on one's heels nobody works out a route, nor again and again where there is none: one step towards him, and look again.
    if (dist(p.move, stood) > 0.8) { stood = { x: p.move.x, z: p.move.z }; stoodAt = a.now; }
    // Unless there is something between us: then he goes round it, whoever is shooting.
    const blocked = a.now - stoodAt > 1200;
    if ((!blocked && attackers().some((o) => o !== e)) || a.now - (noWay.get(e) ?? -Infinity) < 3000) { s.input.yaw = Math.atan2(e.move.x - p.move.x, e.move.z - p.move.z); s.walkTo(e.move.x, e.move.z); yield 'walk'; return; }
    const from = a.now; let path = ways.find(p.move, e.move, reach), planned = a.now, was = { x: p.move.x, z: p.move.z }, wasAt = a.now, against = 0;
    while (e.state !== 'dead' && far(e) > reach && a.now - from < 20_000 && p.state !== 'dead') {
      if (!blocked && attackers().some((o) => o !== e)) return;
      if (a.now - wasAt > 1000) { if (dist(was, p.move) < 1 && path?.[0]) { const n = path[0], d = dist(n, p.move) || 1; log(`${clock(now())}  something in the way at ${p.move.x.toFixed(1)}, ${p.move.z.toFixed(1)} towards ${n.x.toFixed(1)}, ${n.z.toFixed(1)}`); ways.shut({ x: p.move.x + ((n.x - p.move.x) / d) * 1.4, z: p.move.z + ((n.z - p.move.z) / d) * 1.4 }); planned = 0; if (++against > 5) { never.add(e); s.halt(); return; } } was = { x: p.move.x, z: p.move.z }; wasAt = a.now; }
      if (a.now - planned > 1500) { path = ways.find(p.move, e.move, reach); planned = a.now; }
      if (!path) { noWay.set(e, a.now); return; }
      while (path.length > 1 && dist(path[0]!, p.move) < 0.8) path.shift();
      const to = path.length > 1 ? path[0]! : e.move;
      s.input.yaw = Math.atan2(to.x - p.move.x, to.z - p.move.z); s.walkTo(to.x, to.z);
      yield 'walk';
    }
    s.halt();
  }
  /** Lying there already: whoever stops looking for something because he has fallen is told so a second time. */
  let lies = false;
  /** The hold of the Host he is in, if he is in one. */
  let storming: string | null = null;
  function* die(): Step {
    if (lies) { yield* wait(6000, 'dead'); s.do({ t: 'respawn' }); yield* wait(1000, 'dead'); lies = p.state === 'dead'; return; }
    lies = true; out.deaths++; out.falls.push({ at: now(), level: p.level, where: storming ?? (() => { const o = placeAt(zone.def.id, p.move.x, p.move.z); return o ? PLACES[o].name : 'open country'; })(), by: attackers().map((e) => `${e.def.name} ${e.level}`).join(' + '), hold: storming !== null }); log(`        ${story()}`); { const by = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && far(e) < 14); log(`${clock(now())}  fell at ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}, beside ${by.map((e) => `${e.def.id} ${e.level}${e.target === p.id ? '!' : ''}`).join(', ')}`); } news('event', 'died', false); s.halt(); yield* wait(6000, 'dead'); s.do({ t: 'respawn' }); yield* wait(1000, 'dead'); lies = p.state === 'dead'; }
  /** Whatever is better goes on; what the dead had on them is worth a look. */
  function* wear(): Step {
    // What he is not old enough for yet stays in the bag, and is not tried on every time he opens it.
    for (const item of [...p.inv.bag]) if (!wearProblem(item, classId, p.level) && compare(p.inv.gear, item, classId).verdict === 'better') { s.do({ t: 'equip', uid: item.uid }); yield* stands(1500, 'clothes'); if (Object.values(p.inv.gear).some((g) => g?.uid === item.uid)) news('gear', `${item.name} (${item.rarity} ${item.slot} ${item.ilvl})`, false); }
  }
  let lastWalk = 0, bored = 0;
  /** Out of a room with a narrow door: along one of the longest lines on which nothing stands. Whoever has eyes sees the door; this one feels for it. */
  function* getOut(): Step {
    const lines = Array.from({ length: 32 }, (_, k) => { const w = (k * Math.PI) / 16; let d = 0; while (d < 26 && isClear(zone.collision, p.move.x + Math.sin(w) * (d + 0.4), p.move.z + Math.cos(w) * (d + 0.4), PLAYER_RADIUS)) d += 0.4; return { w, d }; }).sort((x, y) => y.d - x.d).slice(0, 4);
    const { w, d } = lines[Math.floor(zone.rng() * lines.length)]!, from = a.now, to = { x: p.move.x + Math.sin(w) * d, z: p.move.z + Math.cos(w) * d };
    while (a.now - from < 5000 && dist(p.move, to) > 0.6 && p.state !== 'dead' && attackers().length === 0) { s.input.yaw = w; s.walkTo(to.x, to.z); yield 'walk'; }
    s.halt();
  }
  /** Held by something low, a fence across a field: back a step, and over it with a jump, as anybody would. True when he stands on the other side. */
  function* hop(on: Spot): Generator<What, boolean, void> {
    const at = { ...p.move }, d = dist(on, at) || 1, ux = (on.x - at.x) / d, uz = (on.z - at.z) / d, from = a.now, gone = (): number => (p.move.x - at.x) * ux + (p.move.z - at.z) * uz;
    while (a.now - from < 1600 && gone() < 2.2 && p.state !== 'dead' && attackers().length === 0) {
      const back = a.now - from < 300; s.input.yaw = Math.atan2(ux, uz); s.input.jump = !back && Math.floor((a.now - from) / 250) % 2 === 0; s.walkTo(at.x + ux * (back ? -1.5 : 6), at.z + uz * (back ? -1.5 : 6)); yield 'walk';
    }
    s.input.jump = false; return gone() >= 2.2;
  }
  /** By the stones he has touched, where the arrow would send him by them: to the stone, F, and Enter. */
  function* ride(to: Spot): Step {
    const w = !zone.vale && sheetOf(p.move.x) === 0 ? byStone(p.move, to, (id) => p.ways.includes(id)) : null; if (!w) return;
    const at = beforeStone(w.from), on = beforeStone(w.to), fell = out.deaths;
    yield* go(at, 2.5, 'walk'); if (out.deaths > fell || dist(p.move, at) > 4 || p.self.combat) return;
    log(`${clock(now())}  L${p.level}          by waystone from ${siteName(w.from)} to ${siteName(w.to)}`);
    yield* stands(CLICK_MS * 2, 'buttons'); takeWay(zone, p, w.to.id); yield* wait(2500, 'idle');
    if (dist(p.move, on) > 12) { log(`${clock(now())}  the stone did not take him`); teleportPlayer(zone, p, on.x, on.z); yield* wait(300, 'idle'); }
  }
  /** With --horse: up on it for whatever is further than a stone's throw or two. */
  let noSaddle = -Infinity;
  function* saddle(to: Spot): Step {
    if (!onHorse || p.mount || p.self.combat || p.state === 'dead' || p.level < RIDE.level || dist(p.move, to) < 45 || a.now < noSaddle || attackers().length) return;
    if (!p.inv.goods[STEEDS[0]!.good]) p.inv = changePurse(p.inv, 0, { [STEEDS[0]!.good]: 1 });
    yield* wait(150, 'walk'); s.do({ t: 'useGood', id: STEEDS[0]!.good }); yield* wait(RIDE.climbMs + 200, 'walk'); if (p.mount) { out.rides = (out.rides ?? 0) + 1; } else noSaddle = a.now + 8000;
  }
  /** In at the mouth of a cave, or out of it: to the middle of its line, and straight on over it. */
  function* throughMouth(to: Spot): Step {
    const inward = sheetOf(p.move.x) === 0, off = inward ? 0 : UNDER_M, k = inward ? 1 : -1, by = inward ? to : p.move, near = (o: Spot): number => Math.hypot(o.x - trueX(by.x), o.z - by.z);
    const m = CAVES.flatMap((c) => c.plan((x, z) => zone.collision.height(x, z)).mouths).filter((o) => o.from === 0).sort((x, y) => near(x) - near(y))[0]; if (!m) return;
    const sin = Math.sin(m.yaw) * k, cos = Math.cos(m.yaw) * k, was = sheetOf(p.move.x);
    // First to where one stands before it, and not along the bank it lies in.
    if (inward) { yield* go({ x: m.x - sin * 9, z: m.z - cos * 9 }, 1.6); if (p.state === 'dead') return; }
    yield* go({ x: m.x + off - sin * 1.8, z: m.z - cos * 1.8 }, 0.7); if (p.state === 'dead') return;
    // He finds his way by squares, and the bank round a mouth is no matter of squares: whoever has eyes walks round the corner of it.
    const door = { x: m.x + off - sin * 1.8, z: m.z - cos * 1.8 };
    if (dist(p.move, door) > 2 && dist(p.move, door) < 45 && attackers().length === 0) { log(`${clock(now())}  led to the mouth of the cave by the hand, from ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}`); yield* wait(4000, 'walk'); teleportPlayer(zone, p, door.x, door.z); }
    const from = a.now;
    // Well past it: the ground is the same on both sides there, and half a step back is out again.
    const past = (): number => (trueX(p.move.x) - m.x) * sin + (p.move.z - m.z) * cos;
    while ((sheetOf(p.move.x) === was || past() < 5) && a.now - from < 5000 && (p.state as string) !== 'dead') { s.input.yaw = Math.atan2(sin, cos); s.walkTo(p.move.x + sin * 3, p.move.z + cos * 3); yield 'walk'; }
    s.halt(); mapFor(); log(`${clock(now())}  ${inward ? 'into' : 'out of'} the cave${sheetOf(p.move.x) === was ? ', and that did not work' : ''}`);
  }
  function* go(to: Spot, reach: number, what: What = 'walk', fights = true): Step {
    mapFor();
    if (sheetOf(to.x) !== sheetOf(p.move.x)) { yield* throughMouth(to); if (p.state === 'dead' || sheetOf(to.x) !== sheetOf(p.move.x)) return; }
    if (fights) { yield* ride(to); yield* saddle(to); }
    ways.keepOff = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.def.rank !== 'normal' && !e.mild && p.level < e.level + 2).map((e) => e.home);
    if (land.id) for (const h of zone.war?.holds.values() ?? []) if (h.def.id !== storming && h.s.owner !== 'free' && dist(h.def, p.move) < 900) ways.keepOff.push({ x: h.def.x, z: h.def.z, r: h.def.r + 24 });
    let path = ways.find(p.move, to, reach), best = Infinity, bestAt = a.now, tries = 0, hops = 0; const fell = out.deaths;
    // Run into a corner between two walls, he once stood there for half an hour: back out of it first.
    if (!path) { log(`${clock(now())}  no way to ${to.x.toFixed(0)}, ${to.z.toFixed(0)}`); if (fights) yield* getOut(); return; }
    while (dist(p.move, to) > reach) {
      if (p.state === 'dead') { yield* die(); return; }
      if (fights && attackers().length > 0) { yield* fight(null); if (out.deaths > fell) return; path = ways.find(p.move, to, reach) ?? [to]; best = Infinity; bestAt = a.now; continue; }
      while (path.length > 1 && dist(path[0]!, p.move) < 0.9) { path.shift(); best = Infinity; }
      const next = path[0]!, d = dist(next, p.move);
      if (d < best - 0.2) { best = d; bestAt = a.now; } else if (a.now - bestAt > 1200) { if (hops < 3 && (yield* hop(next))) { hops++; path = ways.find(p.move, to, reach) ?? [to]; best = Infinity; bestAt = a.now; continue; } ways.shut({ x: p.move.x + ((next.x - p.move.x) / (d || 1)) * 1.4, z: p.move.z + ((next.z - p.move.z) / (d || 1)) * 1.4 }); if (++tries > 6) { log(`${clock(now())}  stuck at ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}`); yield* getOut(); return; } path = ways.find(p.move, to, reach) ?? [to]; best = Infinity; bestAt = a.now; s.input.jump = true; }
      s.input.yaw = Math.atan2(next.x - p.move.x, next.z - p.move.z); s.walkTo(next.x, next.z);
      lastWalk = a.now;
      yield what;
    }
    s.halt();
  }

  // ── People ──
  const has = (e: NpcEntity): boolean => talesAt(p, e.person!.id).some((o) => (o.status === 'ready' || o.status === 'available') && !(hopeless.get(o.id) ?? 0));
  const lessons = () => LESSONS[classId].filter((l) => lessonState(l, taughtTo(p), p.level, p.inv.coins) === 'open');
  /** Those one has not got to, and how often. */
  const missed = new Map<string, number>();
  const sells = (e: NpcEntity): boolean => !!e.person?.vendor && VENDORS[e.person.vendor].goods.includes('potion');
  function* visit(e: NpcEntity): Step {
    // Some stand behind their counter: then three steps are near enough, as they are for everybody who presses F.
    yield* go(e.move, ways.find(p.move, e.move, 2.4) ? 2.4 : 3.6);
    // Whoever has come through a brook does not stop to talk in the middle of it.
    if ((zone.collision.water?.(p.move.x, p.move.z)?.depth ?? 0) > 0.3) yield* go(e.move, 1);
    if (p.state === 'dead') return;
    if (far(e) > 4) { missed.set(e.person!.id, (missed.get(e.person!.id) ?? 0) + 1); s.input.yaw = zone.rng() * 6.28; const from = a.now; while (a.now - from < 1500) { s.walkTo(p.move.x + Math.sin(s.input.yaw) * 4, p.move.z + Math.cos(s.input.yaw) * 4); yield 'walk'; } s.halt(); return; }
    s.do({ t: 'interact', id: e.id }); yield* stands(CLICK_MS, 'buttons');
    for (let n = 0; n < 12; n++) {
      listen();
      const o = talesAt(p, e.person!.id).find((x) => (x.status === 'ready' || x.status === 'available'));
      if (!o) break;
      const t = TALES[o.id]!;
      if (o.status === 'ready') {
        yield* reads('rewards', endOf(t, wire(t.id)?.parts ?? []).done);
        const gifts = taleGifts(t, classId), best = Math.max(0, gifts.findIndex((g) => compare(p.inv.gear, g, classId).verdict === 'better'));
        s.do({ t: 'quest', action: 'turnin', questId: t.id, rewardChoice: best }); yield* stands(CLICK_MS, 'buttons');
        if (p.tales.done.includes(t.id)) { out.done.push(t.id); news('done', t.name); } else break;
        // "Hand it in and put it on": one button.
        const mine = gifts[best] && p.inv.bag.find((i) => i.name === gifts[best]!.name && i.base === gifts[best]!.base);
        if (mine && !wearProblem(mine, classId, p.level) && compare(p.inv.gear, mine, classId).verdict === 'better') { s.do({ t: 'equip', uid: mine.uid }); news('gear', `${mine.name} (${mine.rarity} ${mine.slot} ${mine.ilvl})`, false); }
        yield* wear();
      } else {
        yield* reads('offers', t.text);
        s.do({ t: 'quest', action: 'accept', questId: t.id }); yield* stands(CLICK_MS, 'buttons');
        news('quest', t.name); out.offers.push({ at: now(), level: p.level, id: t.id, meant: t.level, ...(t.page ? { page: t.page } : {}) }); log(`        offered at level ${p.level}, meant for ${t.level}`);
      }
    }
    if (e.person!.trainer === classId || e.person!.trainer === 'all') while (lessons().length > 0) { const l = lessons()[0]!; s.do({ t: 'service', npc: e.id, what: 'train' }); yield* stands(400, 'lessons'); s.do({ t: 'train', abil: l.abil }); yield* stands(4000, 'lessons'); if (lessons()[0] === l) break; }
    if (land.level > 1 && !e.person!.vendor && e.person!.inn && (p.inv.goods.potion ?? 0) < 6 && p.inv.coins > 1500) { const n = 8 - (p.inv.goods.potion ?? 0); p.inv = changePurse(p.inv, -n * itemlessPrice, { potion: n }); yield* stands(1500, 'shops'); }
    if (e.person!.vendor) { s.do({ t: 'service', npc: e.id, what: 'trade' }); yield* stands(700, 'shops'); s.do({ t: 'sellJunk' }); yield* stands(500, 'shops');
      // Whoever has money and nothing left to drink buys some, over the counter like everybody else.
      const n = Math.min(5 - (p.inv.goods.potion ?? 0), Math.floor(p.inv.coins / (itemlessPrice * 1.6))); if (sells(e) && n > 0) { s.do({ t: 'trade', action: 'buy', id: 'potion', n }); yield* stands(900, 'shops'); }
    }
    if (p.inv.bag.length > INVENTORY_SIZE - 6) p.inv = { ...p.inv, bag: p.inv.bag.slice(-6) };
  }

  /** To somebody the arrow points at, whether they can be seen from here or not. */
  function* call(who: PersonId): Step {
    if (!person(who)) yield* go(PEOPLE[who], 12);
    for (let i = 0; i < 40 && !person(who); i++) yield* wait(200, 'idle');
    const e = person(who); if (e) yield* visit(e);
  }

  // ── Errands ──
  /** This script turns the clock. Whoever looks round for ever without a moment going by has a fault, and says so instead of standing still. */
  let lookedAt = -1, looks = 0;
  const looking = (): true => { if (a.now !== lookedAt) { lookedAt = a.now; looks = 0; } else if (++looks > 5000) throw new Error(`the player goes round in circles at ${clock(now())}, ${p.state}, ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}: ${(tales?.log ?? []).map((w) => w.id).join(', ')}`); return true; };
  const alive = (foes: readonly EnemyId[], r: number, of?: TaleDef): EnemyEntity[] => looking() && [...zone.enemies.values()].filter((e) => e.state !== 'dead' && !never.has(e) && foes.includes(e.def.id) && (!of || isMeant(of, e.def.id, e.level)) && far(e) < r && e.level < p.level + 4 && (e.def.rank !== 'normal' || !boss(e.home))).sort((x, y) => far(x) - far(y));
  /** A find of the continent: stand before it, use it, and take what settles it. */
  function* discoverIt(id: keyof typeof FINDS): Step {
    const f = FINDS[id]!, spot = standOf(f), k = FIND_KINDS[f.kind], done = (): boolean => (p.finds[id] ?? 0) >= 2;
    // A stone may lie right before it: then from the side, as anybody would.
    const before = { x: spot.x + Math.sin(f.yaw) * 1.8, z: spot.z + Math.cos(f.yaw) * 1.8 }, reach = ways.shutIn(p.move, before, 1.6) ? 3 : 1.6;
    yield* go(before, reach); yield* wait(700, 'idle');
    for (let n = 0; n < 4 && !done() && p.state !== 'dead'; n++) {
      const near = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && !never.has(e) && far(e) < (n ? 24 : 12)).sort((x, y) => far(x) - far(y))[0];
      if (near) { yield* fight(near); yield* go(before, reach); }
      // Nobody reads with teeth in his leg.
      for (let k = 0; k < 24 && p.self.combat && attackers().length === 0; k++) yield* wait(500, 'idle');
      if (attackers().length) { yield* fight(null); continue; }
      const e = [...zone.npcs.values()].find((o) => o.find?.id === id); if (!e) { yield* wait(1000, 'idle'); continue; }
      s.do({ t: 'interact', id: e.id }); yield* wait(k.ms + 400, 'work');
      const choices = choicesOf(f); if (choices.length === 0) { if (isRead(f) && !done()) yield* wait(900, 'idle'); continue; }
      const said = [...s.messages].reverse().find((m) => m.t === 'meet'); yield* reads('finds', JSON.stringify(f.text).slice(0, 600));
      const pick = said?.t === 'meet' ? said.open.find((q) => !choices[q]!.open) ?? said.open[0] : choices.findIndex((c) => !c.open);
      s.do({ t: 'find', npc: e.id, pick: Math.max(0, pick ?? 0) }); yield* wait(600, 'work');
      if (attackers().length) yield* fight(null);
    }
  }
  /** What lies in the ground or on a thorn, nearest first; for hides, `beasts` brings one down and this takes it off. */
  function* gather(of: readonly string[], open: () => boolean, beasts: () => Step): Step {
    const from = a.now, bare = [...zone.enemies.values()].filter((e) => e.state === 'dead' && far(e) < 40 && canSkin(e, p.id));
    while (open() && a.now - from < 300_000 && p.state !== 'dead') {
      if (attackers().length) { yield* fight(null); continue; }
      const skins = [...zone.enemies.values()].filter((e) => e.state === 'dead' && far(e) < 40 && canSkin(e, p.id)).sort((x, y) => far(x) - far(y))[0];
      if (skins) { yield* go(skins.move, 2.2, 'walk', false); s.do({ t: 'skin', id: skins.id }); yield* wait(GATHER_MS + 350, 'work'); listen(); continue; }
      const node = CRAFT_NODES.filter((n: CraftNode) => n.zone === zone.def.id && of.includes(n.material.id) && isGrown(p.crafts, n.id, Date.now()) && !sent.has(`node ${n.id}`)).sort((x, y) => d2(x) - d2(y))[0];
      if (!node) { if (bare.length) return; yield* beasts(); listen(); if (!open()) return; continue; }
      yield* go(node, 1.8); const e = [...zone.npcs.values()].find((o) => o.craft?.node === node);
      if (!e) { sent.add(`node ${node.id}`); continue; }
      yield* wait(250, 'idle'); const had = goods(of); s.do({ t: 'interact', id: e.id }); yield* wait(GATHER_MS + 350, 'work');
      if (goods(of) === had) { sent.add(`node ${node.id}`); const m = s.messages.findLast((x) => x.t === 'notice'); log(`${clock(now())}  nothing from ${node.id} at ${far(e).toFixed(1)} m: ${m?.t === 'notice' ? m.text : ''}`); } listen();
    }
  }
  const d2 = (o: Spot): number => dist(p.move, o), goods = (of: readonly string[]): number => of.reduce((n, id) => n + (p.inv.goods[id] ?? 0), 0);
  /** To the place the trade is worked at, take it up if need be, and make the first thing asked for that there is stuff for. */
  function* make(g: Extract<TaleGoal, { t: 'make' }>): Step {
    const q = patternOf(g.patterns[0]!)!, at = [...zone.npcs.values()].find((e) => e.craft?.station?.trade === q.trade); if (!at) return;
    // To the door first, which his map of the streets still knows, and then straight in to it.
    const door = q.trade === 'smith' ? 0 : 1.15, from = (ahead: number): Spot => ({ x: at.move.x + Math.sin(at.move.yaw) * ahead + Math.cos(at.move.yaw) * door, z: at.move.z + Math.cos(at.move.yaw) * ahead - Math.sin(at.move.yaw) * door });
    yield* go(from(4.6), 0.8); const began = a.now, inside = from(0.9);
    while (dist(p.move, inside) > 0.35 && a.now - began < 4000 && p.state !== 'dead') { s.input.yaw = Math.atan2(inside.x - p.move.x, inside.z - p.move.z); s.walkTo(inside.x, inside.z); yield 'walk'; }
    s.halt(); yield* stands(CLICK_MS, 'buttons');
    if (!p.crafts.now.includes(q.trade)) { s.do({ t: 'craft', do: 'take', npc: at.id, trade: q.trade }); yield* stands(2500, 'reads'); }
    const of = materials(q); if (!of) return;
    s.do({ t: 'craft', do: 'make', npc: at.id, pattern: q.id, of, cut: cutsFor(q)[0]!.id, tale: tales!.log.find((w) => TALES[w.id]!.goals.includes(g))?.id }); yield* wait(TRADES[q.trade].ms + 400, 'work');
    const no = s.messages.findLast((m) => m.t === 'notice'); if (no?.t === 'notice' && no.kind === 'error') log(`${clock(now())}  at the bench, ${dist(p.move, at.move).toFixed(1)} m: ${no.text}`); listen();
  }
  const materials = (q: { bill: readonly (readonly [string, number])[] }): string | undefined => { const [fam] = q.bill[0]!; return Object.keys(p.inv.goods).find((id) => materialOf(id)?.family === fam); };
  /** A hold of the Host. Whoever comes alone fights as long as it goes; after that it counts as taken with friends, so that the rest of the evening can be told. */
  function* storm(id: HoldId, open: () => boolean, at: () => Spot | undefined): Step {
    const from = a.now, fell = out.deaths; storming = id;
    while (open() && a.now - from < 480_000 && out.deaths < fell + 2) {
      if (p.state === 'dead') { yield* die(); continue; }
      const to = at(), foe = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && !never.has(e) && far(e) < 46 && (!to || dist(e.move, to) < 90)).sort((x, y) => far(x) - far(y))[0];
      if (foe) { yield* fight(foe); listen(); continue; }
      if (to && dist(to, p.move) > 6) { yield* go(to, 5); continue; }
      yield* wait(1500, 'idle');
    }
    storming = null;
    if (open()) { log(`${clock(now())}  ${id} taken with friends`); freeHold(zone.war!, id, null); yield* wait(1500, 'idle'); }
    news('event', `${id} falls${open() ? '' : ` after ${clock(a.now - from)}`}`, false);
  }
  function* pursue(t: TaleDef, i: number): Step {
    const g = t.goals[i]!, open = (): boolean => goalOpen(t, wire(t.id)?.parts ?? [], i), at = (): Spot | undefined => { const land = 'area' in g ? PLACES[g.area as PlaceId] : null, some = wire(t.id)?.goals ?? [], there = land && some.length > 1 ? some.filter((o) => dist(o, land) < land.r + 90) : some, all = there.length ? there : some; if (g.t !== 'use') return all[0]; /* The things themselves are marked on the map, and not only the wood they lie in. */ const lying = all.filter((o) => o.r <= 4); return lying.find((o) => !boss(o)) ?? lying[0] ?? all[0]; };
    const hunt = function* (foes: readonly EnemyId[], tool?: Extract<TaleGoal, { t: 'useOn' }>): Step {
      const from = a.now, area = 'area' in g ? PLACES[g.area as PlaceId] : null; let round = 0;
      const fell = out.deaths; while (open() && a.now - from < 480_000 && out.deaths === fell) {
        const e = alive(foes, 48, t)[0];
        if (e && tool) {
          // Between one and the next he sits down like everybody else.
          if (attackers().length === 0) yield* rest();
          // Bring them down as far as it takes, then the other hand.
          while ((e.state as string) !== 'dead' && open() && p.state !== 'dead' && a.now - from < 480_000) {
            if (tool.when === 'weak' && e.hp < e.stats.maxHp * TOOL.weak) break;
            if (far(e) > (classId === 'warrior' ? 2.8 : REACH[classId])) { yield* approach(e, classId === 'warrior' ? 2.4 : REACH[classId] - 1); if (far(e) > REACH[classId] + 6) break; }
            // A trunk or a bank between us: closer, until one sees him. He stood there with his bow drawn for eight minutes.
            else if (classId !== 'warrior' && !p.casting && lineOfSightBlocked(zone.collision, p.move.x, p.move.z, e.move.x, e.move.z)) { yield* approach(e, far(e) < 5 ? 0.9 : Math.max(3, far(e) - 4)); yield 'fight'; continue; }
            PLAY[classId](a, s, { target: () => e }, PERSON); yield 'fight';
          }
          if (tool.when === 'dead' ? e.state === 'dead' : e.hp < e.stats.maxHp * TOOL.weak) { yield* go(e.move, 2.4, 'walk', false); s.do({ t: 'tool', tale: t.id, target: e.id }); yield* wait(900, 'work'); listen(); }
          if (attackers().length) yield* fight(null);
          // Every round costs time, also one in which nothing came of it: this script turns the clock, and a round for nothing would stop the world.
          if (p.state === 'dead') { yield* die(); return; }
          yield 'idle';
          continue;
        }
        if (e) { yield* fight(e); yield* wait(e.state !== 'dead' ? 600 : 100, 'idle'); listen(); continue; }
        const m = at() ?? area; if (!m) return;
        // Nobody in sight: once round the place.
        const r = ('r' in m ? (m as { r: number }).r : 30) * 0.7, w = (round++ * 2.4) % 6.28;
        const spot = { x: m.x + Math.sin(w) * (round === 1 ? 0 : r), z: m.z + Math.cos(w) * (round === 1 ? 0 : r) };
        // Nobody walks up to a skull because the middle of the place happens to be there.
        if (boss(spot, 26) && round < 9) { yield 'idle'; continue; }
        if (dist(spot, p.move) > 5) { const before = dist(spot, p.move); const w2 = go(spot, 5); for (;;) { if (alive(foes, 30, t).length > 0) break; const n = w2.next(); if (n.done) break; yield n.value; } if (dist(spot, p.move) > before - 1) yield* wait(1500, 'idle'); } else yield* wait(2000, 'idle');
      }
    };
    const work = function* (thing: string, more?: () => Step): Step {
      const from = a.now; let looked = 0;
      const fell = out.deaths; while (open() && a.now - from < 420_000 && out.deaths === fell && looked < 14) {
        const to = at() as (Spot & { r?: number }) | undefined; if (!to) { yield* wait(1000, 'idle'); continue; }
        // Only the place is known, not the thing: once round it with open eyes.
        if ((to.r ?? 0) > 4) {
          const q = Math.min(150, to.r! * 0.75) * (0.35 + 0.65 * zone.rng()), w = zone.rng() * 6.28, w2 = go({ x: to.x + Math.sin(w) * q, z: to.z + Math.cos(w) * q }, 5); looked++;
          for (;;) { const n = w2.next(), now2 = at() as { r?: number } | undefined; listen(); if (n.done || !now2 || (now2.r ?? 0) <= 4) break; yield n.value; }
          s.halt(); yield 'walk'; continue;
        }
        // Whoever stands beside it has to go first.
        yield* go(to, 2.4);
        const near = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && far(e) < 9)[0];
        if (near) { yield* fight(near); yield 'idle'; continue; }
        const e = [...zone.npcs.values()].find((o) => o.thing?.id === thing && o.state !== 'dead' && far(o) < 3);
        if (!e) { yield* wait(700, 'idle'); continue; }
        const n = wire(t.id)?.parts[i] ?? 0;
        // Whoever still has one foot in the air is not let near it.
        s.halt(); yield* wait(200, 'idle');
        s.do({ t: 'interact', id: e.id }); yield* wait(e.thing!.ms + 350, 'work'); listen();
        if (attackers().length) yield* fight(null);
        if (more) { if (open() && !zone.realm?.scenes.some((x) => x.thing === e.id)) { looked++; yield* wait(700, 'idle'); continue; } yield* more(); return; }
        if ((wire(t.id)?.parts[i] ?? 0) === n && open()) yield* wait(500, 'idle');
      }
    };
    /** Until the scene is over. */
    const stand = function* (): Step {
      const from = a.now;
      while (open() && a.now - from < 420_000) {
        listen();
        if (p.state === 'dead') { yield* die(); return; }
        if (attackers().length > 0) { yield* fight(null); yield 'fight'; continue; }
        const sc = zone.realm?.scenes[0]; if (!sc) return;
        // Whoever goes for the one I walk with is my business, too.
        const after = [...sc.foes].map((id) => zone.enemies.get(id)).filter((e): e is EnemyEntity => !!e && e.state !== 'dead' && far(e) < 45).sort((x, y) => far(x) - far(y))[0];
        if (after) { yield* fight(after); yield 'fight'; continue; }
        const w = sc.walker && zone.npcs.get(sc.walker.npc);
        if (w && far(w) > 7) { // There may be a house between us: round it, and not against it.
          const way = go(w.move, 5); for (let k = 0; k < 40; k++) { const n = way.next(); if (n.done) break; yield n.value; } yield 'walk'; } else { s.halt(); yield w ? 'walk' : 'idle'; }
      }
    };
    switch (g.t) {
      case 'talk': {
        const who = g.who ?? enderOf(t, classId); yield* call(who);
        // Whoever has to decide thinks about it for as long as it takes to read both; then the warrior takes the first, and the others the second.
        const e = g.say ? person(who) : undefined, ways = t.goals.flatMap((o, k) => (o.or !== undefined && o.or === g.or ? [k] : [])), way = ways[classId === 'warrior' ? 0 : 1 % ways.length] ?? i;
        if (e) { yield* reads('scenes', ...ways.map((k) => (t.goals[k] as { say?: string }).say)); s.do({ t: 'answer', npc: e.id, tale: t.id, goal: way }); yield* stands(CLICK_MS, 'buttons'); }
        // What they say to it is read as well.
        yield* reads('scenes', (t.goals[g.say ? way : i] as { says?: string }).says);
        return;
      }
      // The arrow may be with the other thing one is here for. What is written on this line has a place of its own.
      case 'explore': { const to = spotOfGoal(t, g) ?? at(); if (to) yield* go(to, Math.max(2, (to as unknown as { r: number }).r - 2)); yield* wait(500, 'walk'); return; }
      case 'kill': yield* hunt(g.enemies); return;
      case 'collect': yield* hunt(g.from); return;
      case 'use': yield* work(g.thing); return;
      case 'defend': yield* work(g.thing, stand); return;
      case 'escort': { /* From afar nobody stands there yet: first to where he lives, as the arrow leads. */ if (!person(g.who)) { yield* go(PEOPLE[g.who], 12); for (let n = 0; n < 40 && !person(g.who); n++) yield* wait(200, 'idle'); } const e = person(g.who); if (!e) return; if (e.spd > 0) { yield* stand(); return; } yield* go(e.move, 2.4); s.do({ t: 'interact', id: e.id }); yield* stands(CLICK_MS, 'buttons'); s.do({ t: 'service', npc: e.id, what: 'lead' }); yield* wait(500, 'idle'); yield* stand(); return; }
      case 'find': yield* discoverIt(g.id); return;
      case 'useOn': yield* hunt(g.enemies, g); return;
      case 'hold': yield* storm(g.id, open, at); return;
      case 'gather': yield* gather(g.of, open, function* () {
        const e = [...zone.enemies.values()].filter((o) => o.state !== 'dead' && !never.has(o) && far(o) < 60 && o.level < p.level + 3 && g.of.includes(hideOf(o.def, o.level)?.id ?? '')).sort((x, y) => far(x) - far(y))[0], to = at();
        if (e) yield* fight(e); else if (to && dist(to, p.move) > 8) yield* go(to, 6); else yield* wait(1500, 'idle');
      }); return;
      case 'make': yield* make(g); return;
      default: hopeless.set(t.id, 9);
    }
  }

  /** Into the thick of it: whoever runs past gets a blow, whoever fights gets a fight. */
  /** The same way goes on as long as it leads to the same spot: whoever starts afresh every second never learns what is in his way. */
  let kept: { to: Spot; way: Step } | null = null;
  const keep = (to: Spot, reach: number): Step => { if (!kept || dist(kept.to, to) > 2.5) kept = { to: { x: to.x, z: to.z }, way: go(to, reach) }; return kept.way; };
  function* join(): Step {
    while (piece && p.state !== 'dead') {
      if (attackers().length > 0) { yield* fight(null); yield 'fight'; continue; }
      const run = runningPieces(zone)[0];
      // The two of Hollowdown: first whoever is after it, then hands on the cart, or round behind the flock.
      if (run && ['piece:fourth', 'piece:drove', 'piece:goose', 'piece:hue', 'piece:post'].includes(run.piece.id)) {
        const foe = castOf(zone, run).filter((e) => e.state !== 'dead' && far(e) < 48).sort((x, y) => far(x) - far(y))[0];
        if (foe) { if (far(foe) > (classId === 'warrior' ? 2.8 : REACH[classId])) { s.input.yaw = Math.atan2(foe.move.x - p.move.x, foe.move.z - p.move.z); s.walkTo(foe.move.x, foe.move.z); yield 'walk'; } else { PLAY[classId](a, s, { target: () => foe }, PERSON); yield 'fight'; } continue; }
        const bird = extrasOf(zone, run).find((e) => e.name === 'The Prisoner');
        if (bird) { if (far(bird) > 1.2) { s.input.yaw = Math.atan2(bird.move.x - p.move.x, bird.move.z - p.move.z); s.walkTo(bird.move.x, bird.move.z); yield 'walk'; } else { s.halt(); yield 'work'; } continue; }
        const runner = extrasOf(zone, run, 'runs')[0];
        if (runner) { if (far(runner) > 3) { s.input.yaw = Math.atan2(runner.move.x - p.move.x, runner.move.z - p.move.z); s.walkTo(runner.move.x, runner.move.z); yield 'walk'; } else { s.halt(); yield 'walk'; } continue; }
        const gentleman = extrasOf(zone, run, 'ram')[0], up = extrasOf(zone, run, 'post')[0], mind = ramOf(run);
        if (gentleman && up && mind) {
          // Between him and the post, and out of the way once he has made up his mind.
          const dx = gentleman.move.x - up.move.x, dz = gentleman.move.z - up.move.z, d = Math.hypot(dx, dz) || 1, aside = mind.does === 'warns' || mind.does === 'runs' ? 3 : 0, spot = { x: up.move.x + (dx / d) * 2.6 - (dz / d) * aside, z: up.move.z + (dz / d) * 2.6 + (dx / d) * aside };
          if (far({ move: spot }) > 0.5) { s.input.yaw = Math.atan2(spot.x - p.move.x, spot.z - p.move.z); s.walkTo(spot.x, spot.z); yield 'walk'; } else { s.halt(); yield 'work'; }
          continue;
        }
        const cart = extrasOf(zone, run, 'cart')[0], flock = extrasOf(zone, run, 'out'), gate = { x: run.piece.stand!.x - 7, z: run.piece.stand!.z - 9 };
        let to: { x: number; z: number } = cart?.move ?? run.piece.at;
        if (!cart && flock.length) {
          // Behind whoever is furthest from the gate; and round them, not through them.
          const m = { x: flock.reduce((n, e) => n + e.move.x, 0) / flock.length, z: flock.reduce((n, e) => n + e.move.z, 0) / flock.length }, back = flock.reduce((b, e) => (dist(e.move, gate) > dist(b.move, gate) ? e : b)).move;
          const d = dist(back, gate) || 1, ux = (back.x - gate.x) / d, uz = (back.z - gate.z) / d, px = p.move.x - m.x, pz = p.move.z - m.z, side = px * -uz + pz * ux, k = side < 0 ? -14 : 14;
          to = px * ux + pz * uz < 2 && Math.abs(side) < 12 ? { x: m.x - uz * k + ux * 6, z: m.z + ux * k + uz * 6 } : { x: back.x + ux * 5, z: back.z + uz * 5 };
        }
        if (dist(p.move, to) > (cart ? 2.6 : 2)) { s.input.yaw = Math.atan2(to.x - p.move.x, to.z - p.move.z); s.walkTo(to.x, to.z); yield 'walk'; } else { s.halt(); yield 'work'; }
        continue;
      }
      if (run && run.piece.id !== 'piece:stampede' && run.piece.id !== 'piece:stack') {
        const stuck = run.piece.id === 'piece:lanterns' ? extrasOf(zone, run).filter((e) => run.part.get(e.id)!.startsWith('stuck')).sort((x, y) => far(x) - far(y))[0] : undefined, called = run.piece.id === 'piece:service' ? extrasOf(zone, run).find((e) => e.state !== 'dead' && (run.text.endsWith(e.name) || (/no name/.test(run.text) && e.name === 'Nobody Knows'))) : undefined, to = stuck?.move ?? called?.move ?? (run.piece.id === 'piece:climb' ? { x: -35.4, z: -221 } : run.piece.id === 'piece:offduty' ? { x: -36, z: -273 } : run.aim ?? run.piece.at);
        // Whoever is told to stand still stands still.
        if (/^He is looking at you/.test(run.text)) { s.halt(); yield 'work'; continue; }
        if (dist(p.move, to) > 1.2) { s.input.yaw = Math.atan2(to.x - p.move.x, to.z - p.move.z); const w = keep(to, 1); for (let i = 0; i < 20; i++) { const n = w.next(); if (n.done) { kept = null; break; } yield n.value; } } else { s.halt(); }
        yield 'idle'; continue;
      }
      const foe = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.slot === null && (e.def.id === 'old_sow' || e.hp >= e.stats.maxHp) && far(e) < 34 && (e.march?.run ?? 0) < 8.5).sort((x, y) => far(x) - far(y))[0], at = piece;
      if (!foe) { if (dist(p.move, at) > 12) { s.input.yaw = Math.atan2(at.x - p.move.x, at.z - p.move.z); const w = keep(at, 8); for (let i = 0; i < 20; i++) { const n = w.next(); if (n.done) { kept = null; break; } yield n.value; } } else { s.halt(); yield 'idle'; } continue; }
      if (far(foe) > (classId === 'warrior' ? 2.8 : REACH[classId])) { s.input.yaw = Math.atan2(foe.move.x - p.move.x, foe.move.z - p.move.z); s.walkTo(foe.move.x + (foe.march ? Math.sin(foe.move.yaw) * 3 : 0), foe.move.z + (foe.march ? Math.cos(foe.move.yaw) * 3 : 0)); yield 'walk'; } else { PLAY[classId](a, s, { target: () => foe }, PERSON); yield 'fight'; }
    }
  }
  /** Which of several things to do for one quest: the one the arrow points at, and that is the nearest, not the first on the list. */
  const spotOfGoal = (t: TaleDef, g: TaleGoal): (Spot & { r: number }) | null => { if (g.t === 'find') return { ...standOf(FINDS[g.id]!), r: 0 }; if (g.t === 'talk') return { ...PEOPLE[g.who ?? enderOf(t, classId)], r: 0 }; if (g.t === 'explore') { const o = g.at && t.region ? spotOf(t.region, g.at) : PLACES[g.area]; return { x: o.x, z: o.z, r: g.r }; } const a = 'area' in g && g.area ? PLACES[g.area as PlaceId] : null; return a ? { x: a.x, z: a.z, r: a.r } : null; };
  const nextOf = (t: TaleDef, w: WireTale): number => {
    const open = t.goals.map((_, k) => k).filter((k) => goalOpen(t, w.parts, k)), to = w.goals[0]; if (open.length < 2 || !to) return open[0] ?? -1;
    const off = (k: number): number => { const at = spotOfGoal(t, t.goals[k]!); return at ? Math.max(0, dist(at, to) - at.r) : 1e4; };
    return open.reduce((a, b) => (off(b) < off(a) - 1 ? b : a));
  };
  /** Where the arrow has sent him, and there was nothing. */
  /** Pages asked for in vain. Whoever fell on the way there has not asked: he sets out again, four times at the most. */
  const sent = new Set<string>(), astray = new Map<string, number>();
  /** Whoever stands beside him at the start may be from next door: he is the one who sends him in. */
  const inLand = (o: Spot): boolean => !land.id || regionAt(trueX(o.x), o.z) === land.id || (!!land.from && dist(o, land.from) < 5);
  /** With a friend: is there something left to see to here, and how long the first of the two has been waiting. */
  let more = false, waited = 0;
  function* live(): Step {
    for (;;) {
      listen(); mapFor();
      if (piece && p.state !== 'dead') { yield* join(); continue; }
      if (p.state === 'dead') { yield* die(); continue; }
      if (attackers().length) { yield* fight(null); yield 'fight'; continue; }
      const o = mate?.it(), help = o && dist(o.p.move, p.move) < 45 ? o.attackers().filter((e) => far(e) < 40)[0] : undefined;
      if (help) { yield* fight(help); yield 'fight'; continue; }
      yield* wait(THINK_MS, 'idle');
      listen();
      // At his side, wherever he goes; and beside him while he lies there.
      if (o && !mate!.leads && dist(o.p.move, p.move) > BESIDE_M) { more = false; yield* go(o.p.move, BESIDE_M * 0.6); if (dist(o.p.move, p.move) > BESIDE_M) yield 'walk'; continue; }
      interface Plan { d: number; what: string; /** Meant for two: only when there is nothing else, as the arrow does it (client ui/tracking.ts). */ later?: boolean; /** Where it is, if somebody has it for him: this hour is about one country, and he stays in it. */ at?: Spot; run(): Step }
      const plans: Plan[] = [], d = (to: Spot): number => Math.hypot(trueDx(p.move.x, to.x), to.z - p.move.z);
      for (const w of tales?.log ?? []) {
        const t = TALES[w.id]!, tried = hopeless.get(w.id) ?? 0;
        if (w.status === 'ready') { const who = enderOf(t, classId), n = p.tales.done.length; if (tried < 3) plans.push({ d: d(person(who)?.move ?? PEOPLE[who]) * (t.page && t.region ? 0.4 : 0.75), at: PEOPLE[who], what: `to ${PEOPLE[who].name} with ${t.name}`, run: function* () { yield* call(who); if (p.tales.done.length === n) hopeless.set(w.id, tried + 1); } }); continue; }
        const i = nextOf(t, w); const lost = beaten.get(w.id); if (i < 0 || tried >= 2 || (lost && lost.n >= 2 && lost.level >= p.level && now() - lost.at < AGAIN_MS)) continue;
        // What is over one's head can wait, and somebody with a skull beside his name needs friends or two more levels.
        if (t.level > p.level + 1 || (t.hard && p.level < Math.min(10, t.level + 1))) continue;
        // With --alone: a camp of the Host says that it is for two or three, and he believes it.
        if (alone && t.goals[i]!.t === 'hold') continue;
        // He knows no way about a dungeon, and none of this is about one.
        if ((t.goals[i] as { inside?: string }).inside) continue;
        const to = w.goals[0]; if (!to) continue;
        plans.push({ later: waitsForFriends({ d: t, ready: false }, p.level, !mate), at: to, d: Math.max(0, d(to) - to.r) + 15 * Math.max(0, t.level - p.level) + tried * 120, what: `${t.name}: ${(t.goals[i] as TaleGoal).label ?? ''}`, run: function* () { const before = w.parts.join(), n = p.level, fell = out.deaths; yield* pursue(t, i); listen(); const w2 = wire(w.id); if (out.deaths > fell) beaten.set(w.id, { level: p.level, n: (beaten.get(w.id)?.n ?? 0) + 1, at: now() }); else if (w2 && w2.status === 'active' && w2.parts.join() === before && p.level === n) hopeless.set(w.id, tried + 1); } });
      }
      // Golden marks one can see from here, or has seen on the map.
      for (const e of zone.npcs.values()) if (e.person && has(e) && (missed.get(e.person.id) ?? 0) < 4) plans.push({ d: d(e.move) + (d(e.move) < 50 ? 0 : 60) + 80 * (missed.get(e.person.id) ?? 0), at: e.move, what: `a golden mark: ${e.person.name}`, run: () => visit(e) });
      // The next page of the country's thread, wherever that is: the arrow goes there of its own accord.
      const page = land.id && tales ? openPage({ log: tales.log, done: new Set([...p.tales.done, ...sent]) }, p.level, land.id) : null;
      if (page) plans.push({ d: d(PEOPLE[page.giver]) * 0.75, at: PEOPLE[page.giver], what: `the next page: ${PEOPLE[page.giver].name}, ${page.name}`, run: function* () { const had = tales!.log.length + p.tales.done.length; yield* call(page.giver); listen(); if (tales!.log.length + p.tales.done.length !== had) return; const e = person(page.giver), n = (astray.get(page.id) ?? 0) + 1; astray.set(page.id, n); if ((e && d(e.move) < 8) || n >= 4) sent.add(page.id); } });
      const trainer = [...zone.npcs.values()].find((e) => e.person?.trainer === classId);
      if (trainer && lessons().length > 0) plans.push({ at: trainer.move, d: d(trainer.move) * (lessons().length > 1 ? 0.6 : 0.9), what: 'a lesson', run: () => visit(trainer) });
      // Nothing left to drink, and money in the purse: on the way past, or when it is not far.
      if ((p.inv.goods.potion ?? 0) === 0 && p.level >= 4 && p.inv.coins > itemlessPrice * 5) { const shop = [...zone.npcs.values()].filter(sells).sort((x, y) => far(x) - far(y))[0]; if (shop) plans.push({ at: shop.move, d: d(shop.move) * 0.8, what: `something to drink from ${shop.person!.name}`, run: () => visit(shop) }); }
      const near = plans.filter((q) => (!q.at || inLand(q.at)) && (!o || mate!.leads || (q.at !== undefined && dist(q.at, o.p.move) < WITHIN_M))).sort((x, y) => x.d - y.d), mine = near.find((q) => !q.later);
      if (o) {
        more = near.some((q) => q.at !== undefined && dist(q.at, p.move) < WITHIN_M && !q.later);
        // The other one is still reading, handing in, or on his way here: one waits, but not for ever.
        if (mate!.leads && (p.state as string) !== 'dead' && (dist(o.p.move, p.move) > WITHIN_M || o.hasMore() && !(near[0]?.at && dist(near[0].at, p.move) < WITHIN_M)) && waited < WAITS_MS) { waited += 1000; yield* wait(1000, 'idle'); continue; }
        waited = 0;
        if (!mate!.leads && near.length === 0) { yield* wait(1000, 'idle'); continue; }
      }
      const other = mine || !land.id || !tales ? null : nextOffer({ log: tales.log, done: new Set([...p.tales.done, ...sent]) }, p.level, classId, land.id, p.move.x, p.move.z, Infinity, !mate);
      const best = mine ?? (other && !waitsForFriends({ d: other, ready: false }, p.level, !mate) ? undefined : near[0]);
      // Nothing in the log and no mark in sight: the arrow knows somebody in this country who has something for him.
      const next = best ? null : other;
      if (next) { log(`${clock(now())}  L${p.level}          the arrow: ${PEOPLE[next.giver].name} (${Math.round(d(PEOPLE[next.giver]))} m) has ${next.name}`); const had = tales!.log.length + p.tales.done.length; yield* call(next.giver); listen(); if (tales!.log.length + p.tales.done.length === had) sent.add(next.id); continue; }
      if (!best) { const foe = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.level <= p.level + 1 && e.def.rank === 'normal').sort((x, y) => far(x) - far(y))[0]; log(`${clock(now())}  L${p.level}          nothing to do, looking for a fight`); if (++bored > 12) { bored = 0; hopeless.clear(); beaten.clear(); missed.clear(); if (land.from) yield* go(land.from, 6); } else if (foe) yield* fight(foe); else yield* wait(3000, 'idle'); continue; }
      log(`${clock(now())}  L${p.level}          -> ${best.what} (${Math.round(best.d)} m)`);
      yield* best.run();
    }
  }

  // With --deaths: the last forty seconds before every fall, to see who joined and when.
  // With --track: where he was every five seconds, for whoever wants to put something in his way.
  const telling = process.argv.includes('--deaths'), tape: string[] = [], tracking = process.argv.includes('--track'), track: string[] = [];
  const life = live(), blank = (): Record<What, number> => ({ walk: 0, fight: 0, read: 0, rest: 0, work: 0, idle: 0, dead: 0 });
  let sat = false, bareS = 0;
  const tick = (): boolean => {
    // Off it with somebody at him: to fight, or thrown (then he has lost some health): where, how far from a road, and whose doing.
    if (sat && !p.mount && p.state !== 'dead' && attackers().length) { out.thrown = (out.thrown ?? 0) + 1; log(`${clock(now())}  off the horse at ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}, ${land.road(p.move.x, p.move.z).toFixed(0)} m from a road, ${Math.round(p.hp / p.stats.maxHp * 100)}%, by ${attackers().map((e) => `${e.def.id} ${e.level} from ${dist(e.home, { x: p.move.x, z: p.move.z }).toFixed(0)} m`).join(', ')}`); } sat = !!p.mount;
    const m = Math.floor(now() / 60_000);
    while (out.spent.length <= m) { out.spent.push(blank()); out.empty.push(0); out.where.push(''); }
    listen();
    if (telling && Math.round(now() / 50) % 40 === 0 && p.state !== 'dead') { tape.push(`   ${clock(now())} ${Math.round((p.hp / p.stats.maxHp) * 100)}% life ${Math.round((p.self.res / p.self.mres) * 100)}% to spend, at ${Math.round(p.move.x)},${Math.round(p.move.z)}: ${attackers().map((e) => `${e.def.id}${e.level} ${Math.round(far(e))} m ${Math.round((e.hp / e.stats.maxHp) * 100)}%${lineOfSightBlocked(zone.collision, p.move.x, p.move.z, e.move.x, e.move.z) ? ` hidden at ${e.move.x.toFixed(1)},${e.move.z.toFixed(1)}` : ''}`).join(', ') || 'nobody'}`); if (tape.length > 22) tape.shift(); }
    if (telling && p.state === 'dead' && tape.length) { log(tape.join('\n')); tape.length = 0; }
    if (tracking && Math.round(now() / 50) % 100 === 0) track.push(`${Math.round(p.move.x)},${Math.round(p.move.z)}`);
    const w = life.next().value ?? 'idle';
    out.spent[m]![w] += 0.05;
    const lonely = w === 'walk' && ![...zone.enemies.values()].some((e) => e.state !== 'dead' && far(e) < 34) && ![...zone.npcs.values()].some((e) => far(e) < 22 && (e.person || e.thing));
    if (lonely) { out.empty[m]! += 0.05; bareS += 0.05; } else if (w !== 'idle' || bareS < 2) { if (bareS > 30) out.bare.push({ at: now() - bareS * 1000, s: Math.round(bareS), x: Math.round(p.move.x), z: Math.round(p.move.z) }); bareS = 0; }
    const here = placeAt(zone.def.id, p.move.x, p.move.z); if (here && !out.where[m]!.includes(PLACES[here].name)) out.where[m] += `${out.where[m] ? ', ' : ''}${PLACES[here].name}`;
    return p.level >= until;
  };
  const end = (): Hour => {
  out.minutes = now() / 60_000;
  if (tracking) log(`track ${track.join(' ')}`);
  void lastWalk; void PLAYER_SPEED; void ENEMIES;
  out.coins = p.inv.coins;
  atTheEnd?.({ level: p.level, xp: p.self.xp, tales: p.tales, inv: p.inv, skills: p.skills, finds: p.finds });
  return out;
  };
  return { p, out, tick, end, attackers, hasMore: () => more };
}

export const clock = (ms: number): string => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
/** Longest stretches without anything new. */
export function gaps(h: Hour, minutes: number, over = 3): { from: number; to: number; before: string }[] {
  const out: { from: number; to: number; before: string }[] = []; let last = 0, what = 'the start';
  for (const n of [...h.news, { at: minutes * 60_000, what: 'the end' }]) { if (n.at - last > over * 60_000) out.push({ from: last, to: n.at, before: what }); last = n.at; what = n.what; }
  return out;
}

/** The country as somebody knows it who comes in from outside: the way from where he stands belongs to it. */
const withTheWayIn = (land: Country): Country => { const { from: f, bounds: b } = land, m = 60; return f ? { ...land, bounds: { minX: Math.min(b.minX, f.x - m), maxX: Math.max(b.maxX, f.x + m), minZ: Math.min(b.minZ, f.z - m), maxZ: Math.max(b.maxZ, f.z + m) } } : land; };

function main(): void {
  const [cls = 'warrior', mins = '60'] = process.argv.slice(2).filter((x) => !x.startsWith('--')), quiet = process.argv.includes('--gaps'), given = (k: string): string | undefined => process.argv.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3), seed = Number(given('seed') ?? 1), minutes = Number(mins), as = given('as') ? (JSON.parse(readFileSync(given('as')!, 'utf8')) as Saved) : undefined, land = given('land') ? withTheWayIn({ ...countryOf(given('land') as RegionId, as?.level ?? Number(given('level') ?? 8)), ...(as ? { as, from: given('from') ? { x: PEOPLE[given('from') as PersonId].x + 2.2, z: PEOPLE[given('from') as PersonId].z + 2.2 } : beforeStone(siteById('briarvale_gate')!) } : {}) }) : given('at') ? { ...VALE, level: Number(given('level') ?? 6), from: { x: Number(given('at')!.split(',')[0]), z: Number(given('at')!.split(',')[1]) }, done: (given('done') ?? '').split(',').filter(Boolean).map((x) => `tale:${x}` as TaleId) } : VALE;
  if (given('with')) {
    const { hours, apart, far } = playPair([cls as ClassId, given('with') as ClassId], minutes, seed, quiet ? undefined : (t) => console.log(t), land, Number(given('until') ?? Infinity)), mid = [...far].sort((x, y) => x - y);
    if (given('json')) writeFileSync(given('json')!, JSON.stringify({ seed, land: land.id ?? 'briarvale', from: land.level, hours, apart, far }));
    for (const h of hours) console.log(`\n${h.classId}: level ${h.levels.at(-1)!.level} after ${Math.round(h.minutes)} min, ${h.deaths} deaths, ${h.done.length} quests; levels: ${h.levels.map((l) => `${l.level} at ${clock(l.at)}`).join('  ')}\nfell: ${h.falls.map((f) => `${clock(f.at)} level ${f.level} in ${f.where} by ${f.by}`).join('; ') || 'never'}\nonly he did: ${h.done.filter((d) => !hours.find((o) => o !== h)!.done.includes(d)).join(', ') || 'nothing'}`);
    console.log(`\nmetres apart: half the time under ${mid[mid.length >> 1]}, nine tenths under ${mid[Math.floor(mid.length * 0.9)]}\none through, the other not: ${apart.map((o) => `${o.id} ${clock(o.s * 1000)} (${o.who} was missing some)`).join('; ') || 'never'}`);
    return;
  }
  for (const c of cls === 'all' ? (['warrior', 'mage', 'ranger'] as const) : [cls as ClassId]) {
    const h = playHour(c, minutes, seed, quiet ? undefined : (t) => console.log(t), land, given('save') ? (o) => writeFileSync(given('save')!, JSON.stringify(o)) : undefined, Number(given('until') ?? Infinity));
    if (given('json')) writeFileSync(given('json')!, JSON.stringify({ seed, land: land.id ?? 'briarvale', from: land.level, ...h }));
    console.log(`\n${c}: level ${h.levels.at(-1)!.level} after ${Math.round(h.minutes)} min, ${h.deaths} deaths, ${h.kills} kills, ${h.done.length} quests, ${h.coins} coins${h.rides ? `, ${h.rides} rides, off again for a fight ${h.thrown ?? 0} times` : ''}; xp ${Object.entries(h.xp).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    console.log(`levels: ${h.levels.map((l) => `${l.level} at ${clock(l.at)}`).join('  ')}`);
    console.log(`more than 3 min without news: ${gaps(h, h.minutes).map((g) => `${clock(g.from)}-${clock(g.to)} after ${g.before}`).join('; ') || 'none'}`);
    const sum = (w: What): number => Math.round((h.spent.reduce((n, x) => n + x[w], 0) / (h.minutes * 60)) * 100);
    console.log(`time: ${(['walk', 'fight', 'read', 'rest', 'work', 'idle', 'dead'] as const).map((w) => `${w} ${sum(w)}%`).join(', ')}; words ${Math.round(h.wordsMs / (h.minutes * 600))}% of it all, the rest of the reading is buttons and lessons (${Object.entries(h.window).sort((x, y) => y[1] - x[1]).map(([k, ms]) => `${k} ${(ms / (h.minutes * 600)).toFixed(1)}%`).join(', ')}); walking with nobody and nothing near ${Math.round(h.empty.reduce((x, y) => x + y, 0))} s`);
    console.log('min  walk fight read rest work  alone  where | new');
    h.spent.forEach((x, m) => console.log(`${String(m).padStart(3)}  ${(['walk', 'fight', 'read', 'rest', 'work'] as const).map((w) => String(Math.round(x[w])).padStart(4)).join(' ')}  ${String(Math.round(h.empty[m]!)).padStart(4)}  ${h.where[m]} | ${h.news.filter((n) => Math.floor(n.at / 60_000) === m).map((n) => `${n.kind} ${n.what}`).join('; ')}`));
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
