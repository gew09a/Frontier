import { AFAR_BIG_M, AFAR_EVERY_TICKS, AFAR_M, AFAR_RARE_M, AFAR_SLACK_M, AFAR_SMALL_M, isUnder, trueDx } from '@frontier/shared';
import { isVeiled, type Entity, type PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { acrossFrom } from '../sim/combat/rules.ts';
import { isThereFor } from '../world/vale/tales.ts';

/**
 * Whoever is too far away to have to do with, but not too far to be seen. A client hears of them a few times a second instead of
 * twenty, in a few numbers each, and only what the eye could tell from there: no health, no target, no cast. Everything one can act
 * on begins where the snapshot begins (AOI_ENTER), as it always has.
 *
 * As in the snapshot, what is said about somebody is the same for everybody and is put into words once. When each client was last
 * told is remembered, so whoever has missed something simply gets it with the next word.
 */
export type AfarView = Map<number, { /** Tick of the last word about it. */ at: number; /** Tick in which it was last found in sight. */ seen: number }>;

/** Everything about somebody as it is now, once worded. */
interface Words { poseAt: number; pose: string; looksAt: number; looks: string }
const worded = new WeakMap<Entity, Words>();
const wordsOf = (e: Entity): Words => { let w = worded.get(e); if (!w) worded.set(e, w = { poseAt: -2, pose: '', looksAt: -2, looks: '' }); return w; };

/** Hundredths are a hair's breadth from there. */
const cm = (v: number): number => Math.round(v * 100) / 100;
function poseOf(e: Entity): string {
  const w = wordsOf(e), { news, wire: { id, x, z, yaw, h, alt } } = e;
  if (w.poseAt === news.moved) return w.pose;
  w.poseAt = news.moved;
  const high = alt !== undefined && alt !== null;
  return (w.pose = `[${id},${cm(x)},${cm(z)},${cm(yaw)}${h !== 0 || high ? `,${cm(h)}` : ''}${high ? `,${cm(alt)}` : ''}]`);
}
function looksOf(e: Entity): string {
  const w = wordsOf(e), { news, wire: { id, st, n, lvl, meta, alt } } = e;
  if (w.looksAt === news.looks) return w.looks;
  w.looksAt = news.looks;
  return (w.looks = JSON.stringify({ id, st, n, lvl, ...(alt === undefined ? {} : { alt }), ...(meta ? { meta } : {}) }));
}
function wholeOf(e: Entity): string {
  const { id, k, d, n, lvl, x, z, h, yaw, st, alt, gear, meta } = e.wire;
  return JSON.stringify({ id, k, d, n, lvl, x: cm(x), z: cm(z), h: cm(h), yaw: cm(yaw), st, ...(alt === undefined || alt === null ? {} : { alt }), ...(gear ? { gear } : {}), ...(meta ? { meta } : {}) });
}

/** From how far off one makes out somebody of this size. */
export function sightOf(e: Entity): number {
  if (e.kind === 'enemy') return e.def.rank !== 'normal' || e.def.radius > 1.2 ? AFAR_BIG_M : e.def.scale < 0.7 ? AFAR_SMALL_M : AFAR_M;
  return e.kind !== 'object' ? AFAR_M : e.role === 'waystone' ? AFAR_BIG_M : AFAR_SMALL_M;
}

/** So far into a cave one can still look out of it. Who is out there far away is told already here, or a whole country would turn up in the step over the line. */
const LOOKS_OUT_M = 22;
/** How far away on the map the land lies that somebody in a mouth looks out on. 0: he does not. */
const outFrom = (zone: Zone, me: PlayerEntity): number => (zone.underland && isUnder(me.move.x) ? acrossFrom(me.move.x, me.move.z, LOOKS_OUT_M) : 0);

/** `fresh`: not known yet. Whoever is known already stays a little longer. */
export function inSightAfar(zone: Zone, me: PlayerEntity, e: Entity, fresh: boolean): boolean {
  // Between walls there is no far away, and nobody is told who waits behind them. Under an open sky there is.
  if ((zone.dungeon && !zone.dungeon.outside(e)) || e === me) return false;
  const r = (zone.dungeon ? Math.max(AFAR_M, sightOf(e)) : sightOf(e)) + (fresh ? 0 : AFAR_SLACK_M), dx = trueDx(me.move.x, e.move.x), dz = e.move.z - me.move.z;
  if (zone.underland && isUnder(me.move.x) !== isUnder(e.move.x) && (isUnder(e.move.x) || outFrom(zone, me) === 0)) return false;
  return dx * dx + dz * dz <= r * r && !isHidden(me, e);
}
/** Somebody who is only there for others, or lies in the ground until one steps on him. */
const isHidden = (me: PlayerEntity, e: Entity): boolean => (e.kind === 'enemy' ? e.ai.doing === 'buried' : e.kind !== 'player' && e.person?.seen !== undefined && !isThereFor(me, e.person));

const around: Entity[] = [];
/** More than this in a land that lives by cells, and the ones nearby are looked up. */
const CROWD = 400;

/**
 * What one client is told in this tick, or null: `keep` are those who have just left its snapshot. Not everybody hears in the same
 * tick, so that none of them has to do all the talking. `eye`: whose place he looks from, if it is not his own.
 */
export function newsFromAfar(view: AfarView, near: ReadonlyMap<number, unknown>, zone: Zone, me: PlayerEntity, keep: string, eye: PlayerEntity = me): string | null {
  const { tick } = zone, mine = (tick + me.id) % AFAR_EVERY_TICKS === 0;
  if (!mine || (zone.dungeon && !zone.sleeps)) return keep ? `{"keep":[${keep.slice(1)}]}` : null;
  const round = Math.floor((tick + me.id) / AFAR_EVERY_TICKS), rare2 = AFAR_RARE_M ** 2, { x: mx, z: mz } = eye.move, reach = AFAR_BIG_M + AFAR_SLACK_M;
  let enter = '', at = '', rare = '', upd = '', leave = '', met = 0;
  const out = outFrom(zone, eye), many = zone.life && zone.entities.size > CROWD;
  for (const off of many && out !== 0 ? [0, out] : [0]) for (const e of many ? zone.grid.query(mx + off, mz, reach, around) : zone.roster ??= [...zone.entities.values()]) {
    if (near.has(e.id) || isVeiled(e, me, zone.players)) continue;
    const known = view.get(e.id);
    if (!inSightAfar(zone, eye, e, !known)) continue;
    met++;
    if (!known) { view.set(e.id, { at: tick, seen: tick }); enter += `,${wholeOf(e)}`; continue; }
    known.seen = tick;
    const { news } = e, dx = trueDx(mx, e.move.x), dz = e.move.z - mz, seldom = dx * dx + dz * dz > rare2;
    if (seldom && (round + e.id) % 2 !== 0) continue;
    if (news.moved > known.at) { if (seldom) rare += `,${poseOf(e)}`; else at += `,${poseOf(e)}`; }
    if (news.looks > known.at) upd += `,${looksOf(e)}`;
    if (news.dressed > known.at) upd += `,${JSON.stringify({ id: e.id, gear: e.wire.gear })}`;
    known.at = tick;
  }
  if (met < view.size) for (const [id, known] of view) if (known.seen !== tick) { view.delete(id); leave += `,${id}`; }
  const said = ([['keep', keep], ['enter', enter], ['at', at], ['rare', rare], ['upd', upd], ['leave', leave]] as const).filter(([, v]) => v);
  return said.length > 0 ? `{${said.map(([k, v]) => `"${k}":[${v.slice(1)}]`).join()}}` : null;
}
