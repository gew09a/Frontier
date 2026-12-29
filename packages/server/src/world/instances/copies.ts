import { DOORSTEP_M, DUNGEONS, ZONES, doorPlace, playedOf, isDungeon, mulberry32, type DungeonId, type ZoneId } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { World } from '../../sim/world.ts';
import { createZone, type Zone } from '../../sim/zone.ts';
import { whoIs, type Party } from '../party/parties.ts';
import { createLife } from './life.ts';
import { shareOf } from './share.ts';

/**
 * Private copies of zones. Whoever walks into a dungeon gets one of their own, shared with their party;
 * it lives as long as somebody is inside and a while longer, and then it is gone without a trace.
 */
export interface Copy {
  key: string;
  dungeon: DungeonId;
  zone: Zone;
  /** Whose it is: a party's, or one character's. */
  party: Party | null;
  owner: string;
  /** Since when nobody is inside; null while somebody is. */
  emptySince: number | null;
  /** Where people stood when they left the world from in here. */
  places: Map<string, { x: number; z: number; yaw: number }>;
  /** Not of the party any more, and until when they may stay. */
  strangers: Map<string, number>;
}
export interface Copies {
  all: Map<string, Copy>; made: number; max: number;
  /** Whose it is, his or his party's. */ belongs(c: Copy, p: PlayerEntity): boolean;
  /** Who has won it: those still in there who did their share of the last fight, and everybody who had a hand in it, by whoIs. Asked of a copy that has come to its end (frontline/halls/). */
  winners(c: Copy): { crew: PlayerEntity[]; who: string[] };
}
const belongs = (c: Copy, p: PlayerEntity): boolean => (c.party ? c.party === p.party : c.owner === whoIs(p));
function winners(c: Copy): { crew: PlayerEntity[]; who: string[] } {
  const life = c.zone.dungeon, last = life?.def.bosses.find((b) => b.last), fight = last && life!.bosses.get(last.id)?.fight, inside = [...c.zone.players.values()];
  // Where it was never fought (dev commands clear rooms) it belongs to whoever is there.
  const crew = fight && fight.work.size > 0 ? inside.filter((p) => shareOf(fight, p) !== null) : inside;
  return { crew, who: [...new Set([...(fight?.work.keys() ?? []), ...crew.map(whoIs)])] };
}

export const MAX_COPIES = 40;
export const KEEP_COPY_MS = 10 * 60_000;
/** Nobody inside for this long: it stops being simulated until somebody comes back. */
const FREEZE_AFTER_MS = 10_000;
const STRANGER_MS = 30_000;

export const createCopies = (max = MAX_COPIES): Copies => ({ all: new Map(), made: 0, max, belongs, winners });
export const copyOf = (w: World, zone: Zone): Copy | undefined => w.copies.all.get(zone.key);

const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'error'): void => { p.outbox.push({ t: 'notice', text, kind }); };

/** The copy this player would walk into, if there is one already. */
export function copyFor(w: World, p: PlayerEntity, dungeon: DungeonId): Copy | null {
  const list = [...w.copies.all.values()].filter((c) => c.dungeon === dungeon), me = whoIs(p), { party } = p;
  if (!party) return list.find((c) => c.party === null && c.owner === me) ?? null;
  const ours = list.find((c) => c.party === party);
  if (ours) return ours;
  // Nobody has been in with this party yet. What one of them has begun alone goes on together: the leader's first.
  const order = [party.leader, me, ...party.members.map((m) => m.who)];
  for (const who of order) { const c = list.find((x) => x.party === null && x.owner === who); if (c) { c.party = party; return c; } }
  return null;
}

/** Null: there are too many already, and none of them can go. */
function makeCopy(w: World, dungeon: DungeonId, party: Party | null, owner: string): Copy | null {
  if (w.copies.all.size >= w.copies.max) {
    const idle = [...w.copies.all.values()].filter((c) => c.emptySince !== null).sort((a, b) => a.emptySince! - b.emptySince!)[0];
    if (!idle) return null;
    dropCopy(w, idle);
  }
  const n = ++w.copies.made, key = `${dungeon}#${n}`, zone = createZone(ZONES[dungeon], mulberry32((w.seed + n * 104729) >>> 0), w.startZone.nextId, w.now, key);
  zone.dungeon = createLife(zone, playedOf(DUNGEONS[dungeon]));
  zone.safe = [];
  const copy: Copy = { key, dungeon, zone, party, owner, emptySince: w.now, places: new Map(), strangers: new Map() };
  w.copies.all.set(key, copy);
  w.zones.set(key, zone);
  return copy;
}

/** Another one for the same people, from the beginning. The old one is theirs no longer. */
export function freshCopy(w: World, old: Copy): Copy | null {
  const c = makeCopy(w, old.dungeon, old.party, old.owner);
  if (c) { old.party = null; old.owner = ''; }
  return c;
}

export function dropCopy(w: World, c: Copy): void {
  if (c.zone.players.size > 0) return;
  w.copies.all.delete(c.key);
  w.zones.delete(c.key);
  c.zone.dungeon?.dispose();
  c.zone.dungeon = null;
}

/** Where `movePlayer` should take somebody who is headed for a dungeon. Null: they stay where they are, and have been told why. */
export function doorTo(w: World, p: PlayerEntity, dungeon: DungeonId): { zone: Zone; at: { x: number; z: number; yaw: number } } | null {
  const c = copyFor(w, p, dungeon) ?? makeCopy(w, dungeon, p.party, whoIs(p));
  if (!c) { note(p, 'Too many people are down there tonight. Try again in a few minutes.'); return null; }
  c.strangers.delete(whoIs(p));
  // Somebody who is already in it walks in at the front again.
  if (!p.outside) p.outside = doorstep(w, dungeon, p);
  const life = c.zone.dungeon!;
  return { zone: c.zone, at: c.zone.players.size === 0 && c.places.size === 0 ? life.entrance : life.checkpoint };
}

/** In front of the entrance on the continent; where that is not loaded, wherever they came from. */
export function doorstep(w: World, dungeon: DungeonId, p: PlayerEntity): NonNullable<PlayerEntity['outside']> {
  const site = w.zones.has('continent') ? doorPlace(dungeon) : undefined;
  if (site && p.zoneId === 'continent') return { zone: 'continent', x: site.x + Math.sin(site.yaw) * DOORSTEP_M, z: site.z + Math.cos(site.yaw) * DOORSTEP_M, yaw: site.yaw };
  return { zone: p.zoneId, x: p.move.x, z: p.move.z, yaw: p.move.yaw };
}

/** The way out of a copy. */
export const wayOut = (w: World, p: PlayerEntity): { to: ZoneId; at: { x: number; z: number; yaw: number } | null } => {
  const o = p.outside;
  return o && w.zones.has(o.zone) ? { to: o.zone, at: { x: o.x, z: o.z, yaw: o.yaw } } : { to: w.startZone.def.id, at: null };
};

/** Out of the world from in here: their place is kept as long as the copy is. */
export function rememberPlace(w: World, zone: Zone, p: PlayerEntity): void {
  const c = copyOf(w, zone);
  if (c && p.characterId !== null) c.places.set(p.characterId, p.state === 'dead' ? zone.dungeon!.checkpoint : { x: p.move.x, z: p.move.z, yaw: p.move.yaw });
}
/** Where somebody was when they left, if that is still there. */
export function placeInCopy(w: World, characterId: string): { zone: Zone; at: { x: number; z: number; yaw: number } } | null {
  for (const c of w.copies.all.values()) {
    const at = c.places.get(characterId);
    if (!at) continue;
    c.places.delete(characterId);
    const g = c.zone.dungeon!;
    // A door may have closed on that very spot, or a floor flooded.
    return { zone: c.zone, at: g.stands(at.x, at.z) ? at : g.checkpoint };
  }
  return null;
}

/** A party has formed: what its first member has begun belongs to all of them. */
export function adoptCopies(w: World, party: Party, owner: string): void { for (const c of w.copies.all.values()) if (c.party === null && c.owner === owner) c.party = party; }

export function resetCopies(w: World, p: PlayerEntity): 'done' | 'inside' | 'none' {
  const me = whoIs(p), mine = [...w.copies.all.values()].filter((c) => (p.party ? c.party === p.party : c.party === null && c.owner === me));
  if (mine.length === 0) return 'none';
  if (mine.some((c) => c.zone.players.size > 0)) return 'inside';
  for (const c of mine) dropCopy(w, c);
  return 'done';
}

/** Between ticks. Returns who has to go, for `tickWorld` to move. */
export function tendCopies(w: World): PlayerEntity[] {
  const out: PlayerEntity[] = [];
  for (const c of [...w.copies.all.values()]) {
    const { players } = c.zone;
    if (players.size > 0) c.emptySince = null; else c.emptySince ??= w.now;
    // The party is over: whoever was left in it goes on with the copy (that is its leader now), and not who has just gone out of it, if he stands in here as well.
    if (c.party && c.party.members.length === 0) { const inside = [...players.values()].map(whoIs), last = c.party.leader; c.owner = inside.includes(last) ? last : inside[0] ?? last; c.party = null; c.strangers.clear(); }
    if (c.emptySince !== null) { if (w.now - c.emptySince > KEEP_COPY_MS) dropCopy(w, c); continue; }
    if (w.tick % 10 !== 0) continue;
    for (const p of players.values()) {
      const me = whoIs(p), belongs = c.party ? p.party === c.party : c.owner === me;
      if (belongs) { c.strangers.delete(me); continue; }
      const until = c.strangers.get(me);
      if (until === undefined) { c.strangers.set(me, w.now + STRANGER_MS); note(p, 'You are not with these people any more. In half a minute you will find yourself outside.', 'info'); } else if (w.now >= until) { c.strangers.delete(me); out.push(p); }
    }
  }
  return out;
}

/** Nobody has been inside for a while: time stands still in there. */
export const isFrozen = (w: World, zone: Zone): boolean => { const c = zone.dungeon ? copyOf(w, zone) : undefined; return !!c && c.emptySince !== null && w.now - c.emptySince > FREEZE_AFTER_MS; };
export { isDungeon };
