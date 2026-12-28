import { OUT_OF_SIGHT_M, WAYSIDES, WAYSIDE_CRATE, taleCoins, taleXp, type WaysideDef, type WaysideLand } from '@frontier/shared';
import { sendInventory } from '../../sim/combat/loot.ts';
import { grantXp } from '../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { emitAt, removeEntity, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { isDark } from '../vale/night.ts';
import { PLOTS, cry, foesOf, folkOf, wander, type Happening } from './plots.ts';
import { ahead, foesAt, idle, nearest, nearestSpot, quietAt, spotFor, taken, type Spot } from './spots.ts';

/**
 * The world does not wait for anybody. By the roads of Briarvale and Hollowdown things happen (shared/data/wayside.ts): they begin
 * ahead of somebody who is on his way and has nothing else on his mind, they go on whether he comes or not, and they end by
 * themselves, well or badly. Never two within a hundred and fifty metres, never in a town or beside anybody one talks to, and where
 * nobody is there is nothing: not a single one of them outlives the last person who could have seen it.
 *
 * `startWayside` is the door for everybody who wants something to happen: these dice here, `/event`, and one day a director.
 */
const TICKS = 2, LOOK_TICKS = 40;
/** Where they come by themselves: only where somebody has watched every one of them from the first word to the last. Elsewhere when called. */
const BY_THEMSELVES: readonly WaysideLand[] = ['briarvale'];
/** So long on the road before the first one; so long between two for the same person; and when there was no room for one, again after this. */
const FIRST_MS = 75_000, FIRST_MORE_MS = 60_000, AGAIN_MS = 170_000, AGAIN_MORE_MS = 110_000, RETRY_MS = 5000;
/** Nobody nearer than this for so long, and it is as if it had never been. */
const LONELY_M = 215, LONELY_MS = 6000;
/** Whoever has helped is thanked if he is still this near. */
const THANKS_M = 70, HEARD_M = 48;
/** When it is over they leave, and are gone once nobody is this near; but not for ever. */
const UNSEEN_M = OUT_OF_SIGHT_M, LEAVES_MS = 150_000, CLOSE_M = 44;

interface Book { on: Happening[]; due: WeakMap<PlayerEntity, number>; /** What he has seen last. */ seen: WeakMap<PlayerEntity, string[]>; alone: WeakMap<Happening, number> }
const books = new WeakMap<Zone, Book>();
const bookOf = (zone: Zone): Book => { let b = books.get(zone); if (!b) books.set(zone, b = { on: [], due: new WeakMap(), seen: new WeakMap(), alone: new WeakMap() }); return b; };
/** Who never says a word, whatever the others of that scene may shout. */
const SPEECHLESS = /wolf|ghoul|unclaimed/;
export const happenings = (zone: Zone): readonly Happening[] => books.get(zone)?.on ?? [];
/** Commands arrive as plain letters (shared/validation), so `two_of_the_watch` comes as `twoofthewatch`: both will do. */
export const waysideNamed = (name: string): WaysideDef | undefined => WAYSIDES.find((d) => d.id.replaceAll('_', '') === name.replaceAll('_', ''));

/** Let this happen here. Null: nobody of that kind lives there, or it is too gentle a place for it. */
export function startWayside(zone: Zone, def: WaysideDef, spot: Spot): Happening | null {
  const who = foesAt(def, spot.land, spot.level);
  if (!who) return null;
  const h: Happening = { def, spot, who, began: zone.now, at: { x: spot.x, z: spot.z }, folk: [], foes: [], prop: null, beasts: [], way: [], back: [], next: new Map(), helpers: new Set(), lucky: zone.rng() < def.luck, how: 'on', since: zone.now, said: '', speaks: zone.now + 1500, swings: new Map(), beat: 0, met: new Set() };
  PLOTS[def.plot].begin(zone, h);
  bookOf(zone).on.push(h);
  return h;
}

/** Zone system. */
export function runWayside(zone: Zone): void {
  if (zone.tick % TICKS !== 0 || (!zone.vale && !zone.realm)) return;
  const b = bookOf(zone);
  // Where nothing comes by itself nobody looks for a place for it either: that search goes over a hundred and eighty metres of road and plants what stands beside it.
  if (zone.tick % LOOK_TICKS === 18 && BY_THEMSELVES.includes(zone.vale ? 'briarvale' : 'hollowdown')) for (const p of zone.players.values()) look(zone, b, p);
  if (b.on.length === 0) return;
  for (const h of b.on) step(zone, b, h);
  b.on = b.on.filter((h) => h.since >= 0);
}

function look(zone: Zone, b: Book, p: PlayerEntity): void {
  const due = b.due.get(p);
  if (due === undefined) { b.due.set(p, zone.now + FIRST_MS + zone.rng() * FIRST_MORE_MS); return; }
  if (zone.now < due || !idle(zone, p)) return;
  const next = spotFor(zone, p, b.on.map((h) => h.at)), spot = next && BY_THEMSELVES.includes(next.land) ? next : null, seen = b.seen.get(p) ?? [], walksInto = spot !== null && ahead(spot, 130).some((q) => taken(zone, q.x, q.z)), calm = spot !== null && !isDark() && quietAt(zone, spot.x, spot.z), all = spot ? WAYSIDES.filter((d) => foesAt(d, spot.land, spot.level) !== null && (d.plot === 'quiet' ? calm : (d.plot !== 'drive' && d.plot !== 'haul') || !walksInto)) : [], fresh = all.filter((d) => !seen.includes(d.id)), pick = fresh.length ? fresh : all, def = pick[Math.floor(zone.rng() * pick.length)];
  if (!spot || !def || !startWayside(zone, def, spot)) { b.due.set(p, zone.now + RETRY_MS); return; }
  b.seen.set(p, [...seen, def.id].slice(-Math.max(1, all.length - 1)));
  // Whoever is on the road with him has seen it as well.
  for (const o of zone.players.values()) if (o === p || Math.hypot(o.move.x - spot.x, o.move.z - spot.z) < OUT_OF_SIGHT_M) b.due.set(o, zone.now + AGAIN_MS + zone.rng() * AGAIN_MORE_MS);
}

const everyone = (h: Happening): number[] => [...h.folk, ...h.foes, ...(h.prop === null ? [] : [h.prop]), ...h.beasts];

function step(zone: Zone, b: Book, h: Happening): void {
  const d = nearest(zone, h.at.x, h.at.z);
  // Also somebody who has gone after one of them: nothing is ever cleared away before anybody's eyes.
  if (d < LONELY_M || everyone(h).some((id) => { const e = zone.entities.get(id); return e !== undefined && nearest(zone, e.move.x, e.move.z) < LONELY_M; })) b.alone.set(h, zone.now); else if (zone.now - (b.alone.get(h) ?? h.began) > LONELY_MS) { clear(zone, h); return; }
  for (const id of h.foes) { const e = zone.enemies.get(id); if (e) for (const p of e.credit) if (zone.players.has(p)) h.helpers.add(p); }
  if (h.how !== 'on') { afterwards(zone, h); return; }
  const how = PLOTS[h.def.plot].tick(zone, h);
  if (how === null) { if (h.def.plot !== 'quiet') chatter(zone, h, d); return; }
  h.how = how === 'well' && h.helpers.size > 0 ? 'helped' : how; h.since = zone.now;
  PLOTS[h.def.plot].end(zone, h);
  const [first] = folkOf(zone, h), one = (list: readonly string[]): string | undefined => list[Math.floor(zone.rng() * list.length)];
  if (h.how === 'helped') for (const id of h.helpers) { const p = zone.players.get(id); if (p && Math.hypot(p.move.x - h.at.x, p.move.z - h.at.z) < THANKS_M) thank(zone, h, p, first ? one(h.def.says.helped) : undefined); }
  else { const text = one(h.how === 'well' ? h.def.says.well : h.def.says.badly); if (first && text) cry(zone, first, text); }
}

/** A word, and a little. Nobody has promised anything. */
function thank(zone: Zone, h: Happening, p: PlayerEntity, word?: string): void {
  const [first] = folkOf(zone, h), coins = taleCoins(h.spot.level, h.def.coins);
  if (first && word) { const text = word.replaceAll('$', p.name); emitAt(zone, { e: 'say', id: first.id, text }, first.move.x, first.move.z, p.id); } else p.outbox.push({ t: 'notice', text: WAYSIDE_CRATE, kind: 'info' });
  p.inv = changePurse(p.inv, coins);
  emitAt(zone, { e: 'loot', items: [], coins, from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  grantXp(zone, p, taleXp(h.spot.level, h.def.xp), 'objective');
}

/** One of them says something, now and then, if there is anybody to hear it. */
function chatter(zone: Zone, h: Happening, d: number): void {
  if (zone.now < h.speaks || d > HEARD_M) return;
  h.speaks = zone.now + 7500 + zone.rng() * 5000;
  const folk = folkOf(zone, h), foes = foesOf(zone, h), theirs = h.def.foesSay ?? [], foeTurn = theirs.length > 0 && (folk.length === 0 || zone.rng() < 0.35), talks = foes.filter((e) => !SPEECHLESS.test(e.def.id));
  const list = foeTurn && talks.length ? theirs : h.def.says.on, by = foeTurn && talks.length ? talks[Math.floor(zone.rng() * talks.length)] : folk[Math.floor(zone.rng() * folk.length)];
  // Never the same thing twice running: with four lines one would hear it.
  const other = list.filter((t) => t !== h.said), text = other[Math.floor(zone.rng() * other.length)];
  if (by && text) { cry(zone, by, text); h.said = text; }
}

function afterwards(zone: Zone, h: Happening): void {
  wander(zone, h);
  if (zone.tick % 20 !== 0) return;
  const late = zone.now - h.since > LEAVES_MS;
  for (const id of everyone(h)) {
    const e = zone.entities.get(id);
    if (!e || (e.kind === 'enemy' && (e.state === 'dead' || e.threat.entries.size > 0))) continue;
    if (nearest(zone, e.move.x, e.move.z) > (late ? CLOSE_M : UNSEEN_M)) removeEntity(zone, id);
  }
  if (![...h.folk, h.prop, ...h.beasts].some((id) => id !== null && zone.entities.has(id)) && foesOf(zone, h).length === 0) h.since = -1;
}
/** All of it, at once. The dead stay where they are: the ground looks after those. */
function clear(zone: Zone, h: Happening): void {
  for (const id of everyone(h)) { const e = zone.entities.get(id); if (e && e.state !== 'dead' || e?.kind === 'npc') removeEntity(zone, e!.id); }
  h.since = -1;
}

/** Dev: this one now, on the road nearest to whoever asks. Null: there is none of that name. */
export function tryWayside(zone: Zone, p: PlayerEntity, name?: string): string | null {
  const def = name ? waysideNamed(name) : undefined;
  if (!def) return null;
  // Where it belongs, if that is near; and if somebody wants to see it here, then here.
  const right = nearestSpot(zone, p.move.x, p.move.z, 22, (s) => foesAt(def, s.land, s.level) !== null), any = right ? null : nearestSpot(zone, p.move.x, p.move.z, 22), most = any && def.foes[any.land]?.at(-1)?.upto, spot = right ?? (any && most ? { ...any, level: Math.max(def.from?.[any.land] ?? 0, Math.min(any.level, most)) } : null), h = spot && startWayside(zone, def, spot);
  if (!spot || !h) return 'Not here: there is no road near, or nobody of that kind lives there.';
  // Near enough to see it, on the road behind it.
  if (Math.hypot(spot.x - p.move.x, spot.z - p.move.z) > 30) { const back = ahead({ ...spot, dir: spot.dir === 1 ? -1 : 1 }, 14).at(-1)!; teleportPlayer(zone, p, back.x, back.z); }
  return `${def.id}, ${Math.round(Math.hypot(spot.x - p.move.x, spot.z - p.move.z))} m away, level ${spot.level}.`;
}
