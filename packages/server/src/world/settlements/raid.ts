import { ENEMIES, REGIONS, waterAt, type EnemyId } from '@frontier/shared';
import { BUILDINGS, STAGE_DEFS, isOpen, lengthOf } from '@frontier/shared/settlements';
import { isActive } from '../../sim/activity.ts';
import { requestState } from '../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../sim/entities.ts';
import { setSafe } from '../../sim/safe.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';
import { sendHome } from '../siegeWaves.ts';
import { giveActivity, note, tellThere, touch } from './towns.ts';
import type { Town, Towns } from './types.ts';

/**
 * Raids. A few waves come in by one of the roads and make for the square, and the town lives through it or has
 * something to mend afterwards. Nothing is ever lost that coins and hammers cannot bring back. They come by
 * themselves only on servers that want them (`w.raids`); `/town raid` calls one at any time. Whatever a proper
 * siege of a settlement becomes one day begins at `startRaid` and ends in `endRaid`.
 */
const LASTS_MS = 9 * 60_000, WAVE_EVERY_MS = 45_000, FIRST_WAVE_MS = 12_000;
/** From this stage on there is something worth taking. */
export const RAID_FROM = 3;
/** How far outside the last house they gather. */
const OUTSIDE_M = 55;
const EVERY_MS = 50 * 60_000;

const idOf = (t: Town): string => `raid:${t.s.id}`;
const defenders = (zone: Zone, t: Town): PlayerEntity[] => [...zone.players.values()].filter((p) => p.state !== 'dead' && Math.hypot(p.move.x - t.s.x, p.move.z - t.s.z) < (t.layout?.radius ?? 40) + 120);

/** A way in: along one of the roads that leave the place, from outside to the hearth. */
function wayIn(t: Town, pick: number): { x: number; z: number }[] | null {
  const l = t.layout!, hearth = l.plan.greens.hearth, ways: { x: number; z: number }[][] = [];
  // The high street goes through the middle: it is a way in from either end. Others begin there and end where the houses do.
  for (const s of l.streets) for (const turned of [false, true]) {
    if (s.kind !== 'main') continue; const all = turned ? [...s.points].reverse() : [...s.points], near = all.reduce((m, p, i) => (Math.hypot(p.x - hearth.x, p.z - hearth.z) < Math.hypot(all[m]!.x - hearth.x, all[m]!.z - hearth.z) ? i : m), 0), line = all.slice(0, near + 1);
    if (line.length < 4 || lengthOf(line) < 30 || Math.hypot(line[0]!.x - hearth.x, line[0]!.z - hearth.z) < l.radius * 0.5 || Math.hypot(line.at(-1)!.x - hearth.x, line.at(-1)!.z - hearth.z) > 40) continue;
    const [p, q] = [line[0]!, line[3]!], d = Math.hypot(p.x - q.x, p.z - q.z) || 1;
    const far = { x: p.x + ((p.x - q.x) / d) * OUTSIDE_M, z: p.z + ((p.z - q.z) / d) * OUTSIDE_M };
    if (waterAt(far.x, far.z)) continue;
    ways.push([far, ...line.filter((_, i) => i % 3 === 0), { x: hearth.x, z: hearth.z }]);
  }
  return ways.length ? ways[pick % ways.length]! : null;
}

export function startRaid(w: Towns, t: Town): string | null {
  const { zone } = w, { s } = t;
  if (t.raid) return 'They are being raided already.';
  if (s.stage < RAID_FROM || !t.layout) return 'There is nothing there worth raiding.';
  const from = wayIn(t, Math.floor(zone.rng() * 97));
  if (!from) return 'There is no road in.';
  const n = defenders(zone, t).length, [lo, hi] = REGIONS[s.region].levels, size = Math.round((3 + s.stage + Math.min(10, n * 1.5)) * (isOpen(s, 'watch') ? 0.8 : 1) * (isOpen(s, 'bulwark') ? 0.65 : isOpen(s, 'palisade') ? 0.85 : 1));
  t.raid = { until: zone.now + LASTS_MS, ids: new Set(), path: from, level: Math.round((lo + hi) / 2), size, left: s.stage >= 5 ? 4 : 3, nextAt: zone.now + FIRST_WAVE_MS, killed: 0, came: 0 };
  // The peace of the place ends where its fences do.
  if (t.safe) setSafe(zone, t.safe, null);
  tellThere(w, t, `Raiders on the road to ${s.name}!`, 'siege');
  if (s.stage >= 4) w.cry(`${s.name} is being raided.`);
  return null;
}

function wave(w: Towns, t: Town): void {
  const { zone } = w, r = t.raid!, [a, b] = [r.path[0]!, r.path[1]!], yaw = Math.atan2(b.x - a.x, b.z - a.z), sin = Math.sin(yaw), cos = Math.cos(yaw), radius = t.layout?.radius ?? 40;
  for (let i = 0; i < r.size; i++) {
    const kind: EnemyId = i % 5 === 4 ? 'brute' : 'skirmisher', aside = (i % 2 ? 1 : -1) * 1.4, ahead = Math.floor(i / 2) * 2.2, x = a.x - sin * ahead + cos * aside, z = a.z - cos * ahead - sin * aside;
    if (waterAt(x, z)) continue;
    const e = createEnemy(zone.nextId(), ENEMIES[kind], r.level, x, z, yaw, 0, null, zone.collision);
    e.march = { path: r.path, next: 1, aside, arrived: false, siege: idOf(t), patrol: false, gate: 0, yard: { x: t.s.x, z: t.s.z, from: 5, to: Math.max(14, radius * 0.6) }, prowlAt: 0 };
    e.awakeUntil = Infinity;
    requestState(e, 'march');
    addEntity(zone, e);
    r.ids.add(e.id);
    r.came++;
  }
}

/** One of them less, whoever did it. */
export function onRaiderDied(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const w = zone.towns, id = e.march?.siege;
  if (!w || !id?.startsWith('raid:')) return;
  const t = w.all.get(id.slice(5));
  if (!t?.raid?.ids.delete(e.id)) return;
  t.raid.killed++;
  for (const p of earners) giveActivity(w, p, t, 3);
}

export function runRaids(w: Towns): void {
  const { zone } = w;
  if (w.raids && zone.now >= w.raidAt) {
    w.raidAt = zone.now + EVERY_MS * (0.7 + zone.rng() * 0.6);
    const likely = [...w.all.values()].filter((t) => t.s.stage >= 4 && !t.raid && t.layout && defenders(zone, t).some((p) => isActive(zone, p)));
    if (likely.length > 0) startRaid(w, likely[Math.floor(zone.rng() * likely.length)]!);
  }
  for (const t of w.all.values()) {
    const r = t.raid;
    if (!r) continue;
    if (r.left > 0 && zone.now >= r.nextAt) { r.left--; r.nextAt = zone.now + WAVE_EVERY_MS; wave(w, t); }
    for (const id of r.ids) if (!zone.enemies.has(id)) r.ids.delete(id);
    if (r.left === 0 && r.ids.size === 0) endRaid(w, t, true); else if (zone.now >= r.until) endRaid(w, t, r.ids.size <= r.came * 0.15);
  }
}

/** `held`: they were driven off. Otherwise something burns, and part of the treasury is gone. */
export function endRaid(w: Towns, t: Town, held: boolean): void {
  const { zone } = w, { s } = t;
  t.raid = null;
  sendHome(zone, idOf(t));
  if (t.safe) setSafe(zone, null, t.safe);
  if (held) {
    const gain = Math.round(STAGE_DEFS[s.stage]!.xp * 0.01);
    s.xp += gain; s.pulse += gain / 4;
    note(w, t, 'Raiders came. They left without anything.');
    tellThere(w, t, `${s.name} has held.`);
    return touch(w, t);
  }
  const loot = Math.floor(s.treasury * 0.1);
  s.treasury -= loot;
  // Walls keep the worst out: with them, one house at most.
  const could = s.built.filter((b) => !b.harmed && !b.shut && BUILDINGS[b.kind].lot !== 'ring' && BUILDINGS[b.kind].lot !== 'green'), n = isOpen(s, 'palisade') ? 1 : 2, hit = new Set<string>();
  for (let i = 0; i < n && could.length > 0; i++) hit.add(could.splice(Math.floor(zone.rng() * could.length), 1)[0]!.kind);
  s.built = s.built.map((b) => (hit.has(b.kind) ? { ...b, harmed: true } : b));
  // Nobody runs it: then the people see to the repairs, as they see to everything.
  if (!s.steward) s.works = [...s.works, ...s.built.filter((b) => hit.has(b.kind)).map((b) => { const whole = BUILDINGS[b.kind].minutes * 30_000; return { kind: b.kind, lot: b.lot, left: whole, whole }; })];
  const what = [...hit].map((k) => BUILDINGS[k as keyof typeof BUILDINGS].name.toLowerCase()).join(' and the ');
  note(w, t, what ? `Raiders came. The ${what} will have to be mended.` : 'Raiders came, and took what they could carry.');
  tellThere(w, t, what ? `${s.name} could not hold them. The ${what} is burning.` : `${s.name} could not hold them.`, 'siege');
  touch(w, t);
}
