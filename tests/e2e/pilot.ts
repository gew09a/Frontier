import {
  ABILITIES, DUNGEONS, ENEMY_ABILITIES, buildNav, cellAt, contRoadDistance, groundOf, insideShape, isDungeon, isPhase, isWide, lineOfSightBlocked, navField, onSheet, playedOf, sheetOfTier, siteById, trueDx, trueX, walkable, wayPoint,
  type ClassId, type ClockPhase, type CollisionWorld, type DungeonId, type GameEvent, type HazardPath, type NavField, type NavGrid,
} from '../../packages/shared/src/index.ts';
import { dungeonWorld } from '../../packages/shared/src/dungeons/check.ts';
import type { DebugEntity, GameDebug } from '../../packages/client/src/debug/types.ts';
import { escape, type Escape, type Perils } from '../bots/evade.ts';
import { ROUTES } from '../bots/routes.ts';

/**
 * Plays in the real client: loaded into the page, it sees what the client was told and acts through the
 * same intents as a hand on the keys. No teleports, no god mode. `delve` goes through a dungeon from the
 * door to the last boss, `hike` across the open land to somewhere. Started by play.mjs (`pilot:35`,
 * `hike:drowned_abbey`), progress in `window.__PILOT__`.
 */
export interface Leg { goal: string; seconds: number; low: number; deaths: number; /** What took his health, and how often somebody has put him right. */ hurt?: Record<string, number>; helps?: number }
export interface Flight { goal: string; legs: Leg[]; deaths: number; done: boolean; note: string; stop(): void }
declare global { interface Window { __PILOT__?: Flight } }

type Tele = Extract<GameEvent, { e: 'tele' }>;
type Haz = Extract<GameEvent, { e: 'haz' }>;
/** A place as the client tells of it: where it truly is, and on which floor. */
type XZ = { x: number; z: number; sheet?: number };
const REACTION_MS = 300, MARGIN = 0.8;
/** First what is best. */
const BLOWS: Readonly<Record<ClassId, readonly string[]>> = {
  warrior: ['savage_strike', 'shield_slam', 'cleave'], mage: ['arcane_blast', 'firebolt'], ranger: ['poison_arrow', 'aimed_shot', 'quick_shot'],
};
const key = (code: string, ms = 90): void => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), ms); };

const isBoss = (def: string): boolean => Object.values(DUNGEONS).some((q) => q.bosses.some((b) => b.enemy === def));

/** What a fighter has to know about where it stands. */
interface Ground {
  inside(x: number, z: number): boolean;
  blocked(a: XZ, b: XZ): boolean;
  /** One step nearer. True: there. */
  toward(to: XZ, near: number): boolean;
  /** Things that move and water that strikes. */
  escape(hazards: readonly Haz[], now: number): Escape | null;
}

/** Fights whatever comes, gets out of what is drawn on the ground, drinks when it is hurt, rests, rises again. True: busy. */
function createFighter(d: GameDebug, g: Ground, log: { deaths(): void; note(t: string): void; health(share: number): void; hurt?(by: string, amount: number): void; /** Not a test of how hard it is, only of whether everything goes: before he falls he is whole again. */ help?(): void }): () => boolean {
  const cls = d.player!.classId as ClassId, melee = cls === 'warrior', teles = new Map<number, Tele>(), hazards = new Map<number, Haz>();
  let seen = d.events.length ? d.events.at(-1)!.at : 0, resting = false, dead = false, potionAt = -1e9, pressedAt = 0, jumpAt = 0;
  const head = (dx: number, dz: number): void => { const l = Math.hypot(dx, dz) || 1; d.setMove(dx / l, dz / l); };

  const listen = (): void => {
    // What came with one message has one time: all of it is heard, or a warning is lost behind a blow.
    const before = seen;
    for (const { at: t, ev } of d.events) {
      if (t <= before) continue;
      seen = t;
      if (ev.e === 'dmg' && ev.dst === d.player?.id && ev.amt > 0) log.hurt?.(ev.abil ?? 'blows', ev.amt / d.player.maxHp);
      if (ev.e === 'tele') teles.set(ev.id, ev); else if (ev.e === 'teleStop') teles.delete(ev.id); else if (ev.e === 'haz') hazards.set(ev.id, ev); else if (ev.e === 'hazStop') hazards.delete(ev.id);
    }
    const now = d.serverNow;
    for (const [k, t] of teles) if (t.end < now - 50) teles.delete(k);
    for (const [k, h] of hazards) if (h.end < now) hazards.delete(k);
  };
  const threatens = (t: Tele, x: number, z: number): boolean => insideShape(t.shape, t.x, t.z, t.yaw, x, z, MARGIN);
  const dodge = (): boolean => {
    const p = d.player!, now = d.serverNow, e = g.escape([...hazards.values()], now);
    if (e?.jump && performance.now() - jumpAt > 500) { jumpAt = performance.now(); key('Space'); }
    if (e?.to) { head(e.to.x - p.x, e.to.z - p.z); return true; }
    const active = [...teles.values()].filter((t) => now >= t.start + REACTION_MS);
    if (!active.some((t) => threatens(t, p.x, p.z))) return false;
    for (let r = 0.6; r < 12; r += 0.6) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (!g.inside(x, z) || active.some((t) => threatens(t, x, z))) continue;
      head(x - p.x, z - p.z);
      return true;
    }
    return false;
  };
  const strike = (e: DebugEntity): void => {
    const p = d.player!, now = performance.now();
    if (now - pressedAt < 150) return;
    pressedAt = now;
    if (d.target?.id !== e.id) d.setTarget(e.id);
    if (!p.auto) key('KeyT');
    if (d.queued || d.gcdRemaining > 250 || d.cast) return;
    const known = d.vale.known, off = (a: string): boolean => (known[a] ?? 0) > 0 && (d.cooldowns[a] ?? 0) < 250 && p.resource >= (ABILITIES[a]?.cost ?? 0);
    if (melee && e.cast && ENEMY_ABILITIES[e.cast.abil]?.interruptible && off('shield_bash') && e.distance < 4) { d.castAbility('shield_bash'); return; }
    if (cls === 'mage' && p.hp < p.maxHp * 0.5 && off('arcane_mend')) { d.setMove(0, 0); d.setTarget(null); d.castAbility('arcane_mend'); return; }
    if (cls === 'mage' && e.distance < 5 && off('frost_nova')) { d.castAbility('frost_nova'); return; }
    const a = BLOWS[cls].find(off);
    if (a) d.castAbility(a);
  };

  return () => {
    const p = d.player!;
    listen();
    if (p.state === 'dead') { if (!dead) { dead = true; log.deaths(); setTimeout(() => { d.respawn(); }, 1500); setTimeout(() => { dead = false; }, 4000); } d.setMove(0, 0); return true; }
    log.health(p.hp / p.maxHp);
    if (log.help && p.hp < p.maxHp * 0.4) log.help();
    const all = d.entities.filter((e) => e.kind === 'enemy' && e.hostile && e.state !== 'dead' && e.hp > 0), foes = all.filter((e) => e.state === 'combat' && (e.target === p.id || (e.distance < 16 && isBoss(e.def))));
    // The choir fights nobody, and has to be silenced all the same.
    if (foes.some((e) => isBoss(e.def))) foes.push(...all.filter((e) => e.def === 'chorister' && !foes.includes(e)));
    if (p.hp < p.maxHp * 0.42 && p.combat && performance.now() - potionAt > 31_000) { potionAt = performance.now(); key('Digit7'); }
    if (dodge()) { log.note('dodging'); return true; }
    if (foes.length > 0) {
      const e = foes.sort((x, y) => Number(isBoss(x.def)) - Number(isBoss(y.def)) || x.distance - y.distance)[0]!, reach = melee ? 2.6 + (isBoss(e.def) ? 0.9 : 0) : 19;
      log.note(`fighting ${e.def} ${Math.round((e.hp / e.maxHp) * 100)}%`);
      if ((g.blocked(p, e) || e.distance > reach) && !d.cast) g.toward(e, melee ? 1.8 : 4); else { d.setMove(0, 0); d.look(Math.atan2(e.x - p.x, e.z - p.z), 0.3); }
      strike(e);
      resting = false;
      return true;
    }
    const body = d.entities.find((e) => e.lootable && e.distance < 3.5);
    if (body) d.loot(body.id);
    const share = Math.min(p.hp / p.maxHp, melee ? 1 : 0.35 + p.resource / 120);
    if (share < 0.7) resting = true; else if (share > 0.95) resting = false;
    if (resting) { log.note('resting'); d.setMove(0, 0); return true; }
    return false;
  };
}

function begin(d: GameDebug, first: string, step: (f: Flight, next: (goal: string | null) => void, leg: () => Leg) => void): Flight {
  let leg: Leg = { goal: first, seconds: 0, low: 1, deaths: 0 }, from = performance.now();
  const flight: Flight = { goal: first, legs: [], deaths: 0, done: false, note: '', stop() { clearInterval(timer); d.setMove(0, 0); } };
  const next = (goal: string | null): void => {
    leg.seconds = Math.round((performance.now() - from) / 1000); flight.legs.push(leg);
    if (goal === null) { flight.done = true; flight.stop(); return; }
    flight.goal = goal; leg = { goal, seconds: 0, low: 1, deaths: 0 }; from = performance.now();
  };
  const timer = setInterval(() => { try { if (!flight.done && d.player && d.ready) step(flight, next, () => leg); } catch (err) { flight.note = String(err); } }, 60);
  window.__PILOT__ = flight;
  return flight;
}

export function delve(d: GameDebug, o: { optional?: boolean; /** Along these goals, and not the way the dungeon has written down for itself. */ route?: readonly string[]; /** Whole again before he falls. */ help?: boolean } = {}): Flight {
  const id = d.zone as DungeonId;
  if (!isDungeon(id)) throw new Error('not in a dungeon');
  const def = DUNGEONS[id], wide = isWide(def), ground = groundOf(id), melee = d.player!.classId === 'warrior';
  /** Everything here is where it truly is; ways, walls and dangers are asked for on the sheet its floor lies on, as the feet are counted. */
  const on = (q: XZ): number => onSheet(q.x, q.sheet ?? 0), spotOf = (q: { x: number; z: number; tier?: string }): XZ => ({ x: q.x, z: q.z, sheet: q.tier ? sheetOfTier(def, q.tier) : 0 });
  const goals = (o.route ?? ROUTES[id]).filter((g) => o.optional || !g.startsWith('?')).map((g) => g.replace('?', ''));
  // A name nobody has here is said at once, and not found out by standing about.
  for (const g of goals) {
    const [k, n] = g.split(':') as [string, string], known: Readonly<Record<string, readonly { id: string }[] | undefined>> = { pack: def.packs, past: def.packs, boss: def.bosses, use: def.fixtures, until: def.clocks ?? [] };
    if (!['go', 'wait'].includes(k) && !known[k]?.some((q) => q.id === n)) throw new Error(`${id} has no ${g}`);
  }
  let world: CollisionWorld | null = null, nav: NavGrid | null = null, stamp = '', fields = new Map<number, NavField>(), at = 0, reached = 0, usedAt = 0, since = performance.now();
  const ways = (): NavGrid => {
    const open = [...d.dungeon!.open].sort().join();
    if (!nav || open !== stamp) { stamp = open; world = dungeonWorld(def, new Set(d.dungeon!.open)); nav = buildNav(world, ground.inside, 0.55, true); fields = new Map(); }
    return nav;
  };
  const toward = (to: XZ, near: number): boolean => {
    const p = d.player!, g = ways(), x = on(to), px = on(p);
    // Right over it on a bridge is not there.
    if (Math.hypot(to.x - p.x, to.z - p.z) <= near && (!wide || Math.abs(world!.height(x, to.z) - p.y) < 3)) { d.setMove(0, 0); return true; }
    const cell = cellAt(g, x, to.z);
    let f = fields.get(cell);
    if (!f) { if (fields.size > 30) fields.clear(); fields.set(cell, f = navField(g, x, to.z, wide ? 2400 : 600)); }
    const w = wayPoint(f, px, p.z, 5) ?? { x, z: to.z }, dx = trueDx(px, w.x), dz = w.z - p.z, l = Math.hypot(dx, dz) || 1;
    d.setMove(dx / l, dz / l);
    d.look(Math.atan2(dx, dz), 0.32);
    return false;
  };
  const place: Ground = {
    inside: (x, z) => ground.inside(onSheet(x, d.player!.sheet), z), toward, blocked: (a, b) => lineOfSightBlocked(world!, on(a), a.z, on(b), b.z),
    escape(hazards, now) {
      const p = d.player!, g = d.dungeon!, x = on(p), room = ground.roomAt(x, p.z)?.id ?? '', fighting = def.bosses.some((b) => g.bosses[b.id] === 'fight' && (b.arena ?? [b.room]).includes(room));
      const perils: Perils = {
        now, def: wide ? playedOf(def) : def, ground, height: world!.height, reactionMs: REACTION_MS, slips: () => false,
        hazards: hazards.map((h): HazardPath & { id: number; def: Perils['hazards'][number]['def'] } => ({ ...h, def: def.hazards.find((q) => q.id === h.hazard)! })),
        floods: fighting ? Object.entries(g.pools).flatMap(([pool, w]) => (w.alarm ? [{ pool, from: w.alarm[0], strikes: w.alarm[1] }] : [])) : [],
      };
      const e = escape(perils, x, p.z, true); return e.to ? { ...e, to: { x: trueX(e.to.x), z: e.to.z } } : e;
    },
  };
  let fighter: (() => boolean) | null = null, helpedAt = -1e9;
  return begin(d, goals[0]!, (flight, next, leg) => {
    if (!d.dungeon) return;
    ways();
    // On a line or in a boat there is nothing to do but to look about.
    if (d.dungeon.riders?.[d.player!.id]) { d.setMove(0, 0); flight.note = 'carried'; return; }
    fighter ??= createFighter(d, place, { deaths() { flight.deaths++; leg().deaths++; /* Through a door that opens for a moment he has to go again. */ const k = goals.slice(Math.max(0, at - 3), at).findIndex((q) => q.startsWith('until:')); if (k >= 0) { at = Math.max(0, at - 3) + k - 1; reached = 0; next(goals[at]!); } }, note(t) { flight.note = t; }, health(s) { leg().low = Math.min(leg().low, s); }, hurt(by, n) { const l = leg(); (l.hurt ??= {})[by] = Math.round(((l.hurt[by] ?? 0) + n) * 100) / 100; }, ...(o.help ? { help() { if (performance.now() - helpedAt < 1200) return; helpedAt = performance.now(); leg().helps = (leg().helps ?? 0) + 1; d.dev({ k: 'heal' }); } } : {}) });
    if (fighter()) return;
    const p = d.player!, g = d.dungeon, [kind, name, more] = flight.goal.split(':') as ['pack' | 'boss' | 'use' | 'go' | 'wait' | 'until' | 'past', string, string?], done = (): void => { at++; reached = 0; since = performance.now(); next(goals[at] ?? null); };
    if (kind === 'boss' ? g.bosses[name] === 'down' : kind === 'use' && g.used.includes(name)) { done(); return; }
    // Behind a gate that something opens for a while: whoever comes too late goes back and does it again.
    const opener = kind === 'go' && more && !g.open.includes(more) ? def.fixtures.find((q) => q.id === flight.goal.split(':')[3]) : undefined;
    if (opener) { flight.note = `${more} is shut`; const there = toward(spotOf(opener), 1.9), e = d.entities.find((q) => q.meta.fixture === opener.id); if (there && e && performance.now() - usedAt > opener.ms + 2500) { usedAt = performance.now(); d.interact(e.id); } return; }
    if (kind === 'go') { const [x, z, tier] = name.split(','); flight.note = 'walking'; if (toward(spotOf({ x: Number(x), z: Number(z), ...(tier ? { tier } : {}) }), 1.8)) done(); return; }
    if (kind === 'wait' || kind === 'until') { flight.note = 'waiting'; d.setMove(0, 0); if (kind === 'wait' ? performance.now() - since > Number(name) : isPhase(def, g.clocks ?? {}, `${name}:${more}` as ClockPhase, d.serverNow)) done(); return; }
    const pack = def.packs.find((q) => q.id === name), lair = def.bosses.find((b) => b.id === name), members = new Set<string>(kind === 'boss' ? [lair!.enemy] : (pack?.members ?? []).map((m) => m.enemy));
    if (kind === 'past') { flight.note = 'letting them pass'; d.setMove(0, 0); if (!d.entities.some((e) => e.hostile && e.state !== 'dead' && members.has(e.def) && e.distance < Number(more ?? 20)) || performance.now() - since > 90_000) done(); return; }
    flight.note = 'walking';
    if (kind === 'use') {
      const f = def.fixtures.find((q) => q.id === name)!;
      // What can be used again and again is never used up: once will do.
      if (f.again && usedAt > since && performance.now() - usedAt > f.ms + 700) { done(); return; }
      const there = toward(spotOf(f), 1.9), e = d.entities.find((q) => q.meta.fixture === name);
      if (there && e && performance.now() - usedAt > f.ms + 2500) { usedAt = performance.now(); d.interact(e.id); }
      return;
    }
    const spots: readonly XZ[] = kind === 'boss' ? [spotOf(lair!)] : [spotOf(pack!), ...(pack!.path ?? []).map(([x, z]) => spotOf({ x, z, ...(pack!.tier ? { tier: pack!.tier } : {}) })), ...(pack!.round?.line ?? []).map(([x, z, tier = pack!.tier]) => spotOf({ x, z, ...(tier && tier !== 'ground' ? { tier } : {}) }))];
    const spot = spots[Math.min(reached, spots.length - 1)]!, prey = d.entities.find((e) => e.hostile && e.state !== 'dead' && members.has(e.def) && spots.some((q) => Math.hypot(e.x - q.x, e.z - q.z) < 9 && (q.sheet ?? 0) === e.sheet));
    if (prey) {
      const sight = !place.blocked(p, prey);
      if (toward(prey, sight ? (melee ? 2.4 : 19) : 0.8) && sight) { d.setTarget(prey.id); if (!p.auto) key('KeyT'); }
      return;
    }
    if (toward(spot, 5) && kind === 'pack' && ++reached >= spots.length) done();
  });
}

/** The cheapest way over the open land, on a grid of six metres: roads count half, what is too steep or too deep not at all. */
function route(from: XZ, to: XZ): XZ[] {
  const M = 6, edge = 260, x0 = Math.min(from.x, to.x) - edge, z0 = Math.min(from.z, to.z) - edge, w = Math.ceil((Math.abs(from.x - to.x) + edge * 2) / M), h = Math.ceil((Math.abs(from.z - to.z) + edge * 2) / M);
  const price = new Float32Array(w * h).fill(-1), cost = new Float32Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), cell = (p: XZ): number => Math.round((p.z - z0) / M) * w + Math.round((p.x - x0) / M), at = (k: number): XZ => ({ x: x0 + (k % w) * M, z: z0 + Math.floor(k / w) * M });
  const priceOf = (k: number): number => { if (price[k]! < 0) { const p = at(k); price[k] = contRoadDistance(p.x, p.z) < 2 ? 0.5 : walkable(p.x, p.z) && walkable(p.x + 2.5, p.z) && walkable(p.x, p.z + 2.5) ? 1 : 60; } return price[k]!; };
  const start = cell(from), goal = cell(to), buckets: number[][] = [[start]];
  cost[start] = 0;
  for (let b = 0; b < buckets.length; b++) for (let i = 0; i < (buckets[b]?.length ?? 0); i++) {
    const k = buckets[b]![i]!;
    if (k === goal) b = buckets.length;
    if (Math.floor(cost[k]!) < b) continue;
    const cx = k % w, cz = Math.floor(k / w);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx, nz = cz + dz, n = nz * w + nx;
      if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      const c = cost[k]! + priceOf(n) * Math.hypot(dx, dz);
      if (c < cost[n]!) { cost[n] = c; back[n] = k; (buckets[Math.floor(c)] ??= []).push(n); }
    }
  }
  const out: XZ[] = [to];
  for (let k = back[goal]!; k >= 0 && k !== start; k = back[k]!) out.push(at(k));
  return out.reverse();
}

/** On foot to a site of the continent, and through its door if it has one. */
export function hike(d: GameDebug, site: string): Flight {
  const goal = siteById(site)!, name = isDungeon(site) ? DUNGEONS[site].name : '';
  let way: XZ[] = [], i = 0, stuckAt = performance.now(), last: XZ = { x: 0, z: 0 }, side = 0, sideUntil = 0, enteredAt = 0, fighter: (() => boolean) | null = null;
  const go = (x: number, z: number): void => { const p = d.player!, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, now = performance.now(), s = now < sideUntil ? side : 0; d.setMove((dx + dz * s) / l, (dz - dx * s) / l); d.look(Math.atan2(dx, dz), 0.3); };
  const toward = ({ x, z }: XZ, near: number): boolean => { const p = d.player!; if (Math.hypot(x - p.x, z - p.z) <= near) { d.setMove(0, 0); return true; } go(x, z); return false; };
  const place: Ground = { inside: walkable, blocked: () => false, toward, escape: () => null };
  return begin(d, `hike:${site}`, (flight, next, leg) => {
    if (d.zone !== 'continent') { next(null); return; }
    fighter ??= createFighter(d, place, { deaths() { flight.deaths++; leg().deaths++; way = []; }, note(t) { flight.note = t; }, health(s) { leg().low = Math.min(leg().low, s); } });
    if (fighter()) { stuckAt = performance.now(); return; }
    const p = d.player!, now = performance.now();
    const door = d.entities.find((e) => e.name === name && e.distance < 40);
    if (door) { flight.note = 'at the door'; if (toward(door, 3) && now - enteredAt > 5000) { enteredAt = now; d.interact(door.id); } return; }
    if (way.length === 0) { way = route(p, goal); i = 0; }
    // Always the furthest point ahead that is near enough to walk straight to.
    while (i < way.length - 1 && Math.hypot(way[i]!.x - p.x, way[i]!.z - p.z) < 9) i++;
    const to = way[i]!;
    flight.note = `on the way, ${Math.round(Math.hypot(goal.x - p.x, goal.z - p.z))} m to go`;
    if (Math.hypot(p.x - last.x, p.z - last.z) > 1.5) { last = { x: p.x, z: p.z }; stuckAt = now; }
    // Something stands in the way: round it, now on this side, now on that.
    if (now - stuckAt > 900) { side = side === 1.6 ? -1.6 : 1.6; sideUntil = now + 1100; stuckAt = now; if (Math.random() < 0.2) way = []; }
    go(to.x, to.z);
  });
}
