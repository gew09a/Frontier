import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { ENEMIES, REGIONS, enemyStats, contSlope, regionAt, rollItem, type EnemyId, type ItemInstance, type Rng, type ServerMsg } from '@frontier/shared';
import type { Family } from '@frontier/shared/crafts';
import { GREAT_FOR, GREAT_ONES, GREAT_SPAN_MS, TOP_STRENGTH, frontMaterial, greatAbout, greatId, greatOf, layTrail, lordScale, type GreatOne, type WireGreat } from '@frontier/shared/frontline';
import { isClear } from '../../../sim/ai/steering.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, girth, removeEntity, rouse, type Zone } from '../../../sim/zone.ts';
import { note, nearestTo, warIn } from '../war/state.ts';

/**
 * The great ones on their ways (shared/src/frontline/wild/great.ts). As long as nobody is near one is a number on its way; whoever comes near enough to see
 * it finds it walking there, and it walks on when he has gone. Killed, it is not back before its time comes round again.
 */
/** Seen from as far as anything is (net/afar.ts): it has to be there before. */
const APPEAR_M = 245, VANISH_M = 300, EVERY_TICKS = 20, TELL_MS = 15_000, /** Of a tick, for laying out their ways after the server has started. */ LAY_MS = 2, /** What the map says is what people have heard, not what they have measured. */ ROUGH_M = 40;
type P = { readonly x: number; readonly z: number };
interface Walker { g: GreatOne; laying: Generator<void, readonly P[] | null> | null; trail: readonly P[]; /** Number of the point it walks to, and metres it still has to go there. */ next: number; left: number; x: number; z: number; about: boolean; span: number; fallenIn: number | null; /** Where it was when it last got on, and when that was. */ still?: { x: number; z: number; at: number }; /** Dev: called, and about till then whatever its own hours are. */ calledTill: number; entity: number | null }
interface Great { all: Walker[]; tellAt: number; told: string }
const greats = new WeakMap<Zone, Great>();

export function settleGreat(zone: Zone): void {
  greats.set(zone, { tellAt: 0, told: '', all: GREAT_ONES.map((g) => ({ g, laying: layTrail(g), trail: [], next: 0, left: 0, x: 0, z: 0, about: false, span: -1, fallenIn: null, calledTill: 0, entity: null })) });
}
const toAll = (zone: Zone, msg: ServerMsg): void => { for (const p of zone.players.values()) p.outbox.push(msg); };
const countryOf = (w: Walker): string => { const c = regionAt(w.x, w.z); return c === null ? 'the land' : REGIONS[c].name; };
function news(zone: Zone, text: string, kind = 'great'): void { toAll(zone, { t: 'notice', kind: 'zone', text }); const f = warIn(zone); if (f) note(f, { node: null, kind, text }); }

function stepAlong(w: Walker, m: number): void {
  while (m > 0 && w.trail.length > 1) {
    const to = w.trail[w.next % w.trail.length]!;
    if (m < w.left) { const k = m / w.left; w.x += (to.x - w.x) * k; w.z += (to.z - w.z) * k; w.left -= m; return; }
    m -= w.left; w.x = to.x; w.z = to.z; w.next = (w.next + 1) % w.trail.length;
    const n = w.trail[w.next]!; w.left = Math.max(0.1, Math.hypot(n.x - w.x, n.z - w.z));
  }
}
/** The rest of the round and once more: it is given another as soon as that is done. */
function setOff(w: Walker, e: EnemyEntity): void {
  const n = w.trail.length, path = [{ x: e.move.x, z: e.move.z }]; for (let i = 0; i < n * 2; i++) { const p = w.trail[(w.next + i) % n]!; path.push({ x: p.x, z: p.z }); }
  e.march = { path, next: 1, aside: 0, arrived: false, siege: null, patrol: false, run: w.g.pace, gate: 0, yard: null, prowlAt: 0 };
  requestState(e, 'march');
}
function appear(zone: Zone, w: Walker): void {
  if ((zone.land?.warm(w.x, w.z, 14, 1) ?? 0) > 0) return;
  const to = w.trail[w.next]!, e = createEnemy(zone.nextId(), ENEMIES[greatId(w.g) as EnemyId], Math.min(TOP_STRENGTH + 1, Math.round((w.g.power + 20) / 10)), w.x, w.z, Math.atan2(to.x - w.x, to.z - w.z), 0, null, zone.collision);
  e.awakeUntil = Infinity; setOff(w, e); addEntity(zone, e); w.entity = e.id;
}
/** Metres round it within which somebody is its business. */
const CROWD_M = 70;
/** Made for five to ten: as tough as those who have come for it, and no less than for the fewest. As with whoever commands a place (war/lord.ts): who falls or leaves does not make it weaker. */
function measure(zone: Zone, e: EnemyEntity): void {
  let there = 0; for (const p of zone.players.values()) if (p.state !== 'dead' && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < CROWD_M) there++;
  const calm = e.threat.entries.size === 0, people = Math.max(GREAT_FOR[0], Math.min(GREAT_FOR[1], there));
  if (e.measuredFor === people || (!calm && people < e.measuredFor)) return;
  const k = lordScale(e.def.rank, people), s = enemyStats(e.def, e.level), share = calm ? 1 : e.hp / e.stats.maxHp;
  e.stats = { ...s, maxHp: Math.round(s.maxHp * k.health), power: s.power * k.power }; e.hp = Math.max(1, share * e.stats.maxHp); e.measuredFor = people;
}
/** It has not got on for so long: whatever it stands in is no way for something of that size. */
const STILL_MS = 12_000, UNSEEN_M = 70;
/** A little further on along its way, where it has room; before somebody's eyes only when it has stood for three times as long. */
function getOn(zone: Zone, w: Walker, e: EnemyEntity): void {
  const q = w.still;
  if (!q || e.state !== 'idle' || e.threat.entries.size > 0 || Math.hypot(e.move.x - q.x, e.move.z - q.z) > 2) { w.still = { x: e.move.x, z: e.move.z, at: zone.now }; return; }
  if (zone.now - q.at < STILL_MS || (zone.now - q.at < 3 * STILL_MS && nearestTo(zone, w.x, w.z) < UNSEEN_M)) return;
  const n = w.trail.length, r = girth(zone, e);
  for (let k = 1; k < Math.min(n, 14); k++) {
    const i = (w.next + k) % n, a = w.trail[i]!, b = w.trail[(i + 1) % n]!;
    if (![0, 0.25, 0.5, 0.75, 1].every((t) => isClear(zone.collision, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, r) && contSlope(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 3) < 0.62)) continue;
    removeEntity(zone, e.id); w.entity = null; w.still = undefined; w.x = a.x; w.z = a.z; w.next = (i + 1) % n; w.left = Math.max(0.1, Math.hypot(b.x - a.x, b.z - a.z)); return;
  }
  w.still = undefined;
}
/** Once a second. */
export function runGreat(zone: Zone): void {
  const h = greats.get(zone);
  if (!h) return;
  const now = Date.now();
  // Their ways are laid while people play, a little in every tick; a server nobody plays on, and most tests, are spared it.
  const lay = zone.players.size > 0 ? h.all.find((w) => w.laying !== null) : undefined;
  if (lay) { const until = performance.now() + LAY_MS; let r = lay.laying!.next(); while (!r.done && performance.now() < until) r = lay.laying!.next(); if (r.done) { lay.laying = null; lay.trail = r.value ?? []; if (lay.trail.length > 1) { lay.x = lay.trail[0]!.x; lay.z = lay.trail[0]!.z; lay.next = 1; lay.left = Math.hypot(lay.trail[1]!.x - lay.x, lay.trail[1]!.z - lay.z); let round = 0; lay.trail.forEach((p, i) => { const q = lay.trail[(i + 1) % lay.trail.length]!; round += Math.hypot(q.x - p.x, q.z - p.z); }); stepAlong(lay, ((now / 1000) * lay.g.pace) % round); } } }
  if (zone.tick % EVERY_TICKS !== 3) return;
  for (const w of h.all) {
    if (w.trail.length < 2) continue;
    const own = greatAbout(w.g, now), t = { span: own.span, about: own.about || now < w.calledTill }, e = w.entity === null ? undefined : zone.enemies.get(w.entity);
    if (e && e.state !== 'dead') {
      // Whoever has been near it and gone would leave it standing asleep.
      measure(zone, e);
      if (e.awakeUntil !== Infinity) { if (e.awakeUntil < zone.now) rouse(zone, e); e.awakeUntil = Infinity; }
      // Where it is counts, not where it ought to be: a fight has led it off its way.
      w.x = e.move.x; w.z = e.move.z; if (e.march) { const done = Math.max(0, e.march.next - 1); if (done > 0) { w.next = (w.next + done) % w.trail.length; e.march.path = [e.march.path[done]!, ...e.march.path.slice(done + 1)]; e.march.next = 1; } if (e.march.arrived || e.march.path.length < 4) setOff(w, e); }
      const p = w.trail[w.next]!; w.left = Math.max(0.1, Math.hypot(p.x - w.x, p.z - w.z));
      getOn(zone, w, e);
      if (w.entity !== null && e.state === 'idle' && (nearestTo(zone, w.x, w.z) > VANISH_M || !t.about)) { if (nearestTo(zone, w.x, w.z) > APPEAR_M) { removeEntity(zone, e.id); w.entity = null; } }
    } else { if (w.entity !== null && !e) w.entity = null; stepAlong(w, w.g.pace * EVERY_TICKS * 0.05); }
    const about = t.about && w.fallenIn !== t.span;
    if (about !== w.about && (w.entity === null || about)) {
      // Whoever has only just come in, and a server that has only just started, are told by the map.
      if (w.span >= 0) news(zone, (about ? w.g.seen : w.g.gone).replace('{at}', countryOf(w)));
      w.about = about;
    }
    w.span = t.span;
    if (w.about && w.entity === null && nearestTo(zone, w.x, w.z) < APPEAR_M) appear(zone, w);
  }
  if (zone.now >= h.tellAt) { h.tellAt = zone.now + TELL_MS; const list = wire(zone, h), text = JSON.stringify(list); if (text !== h.told) { h.told = text; toAll(zone, { t: 'great', list }); } }
}
const rough = (v: number): number => Math.round(v / ROUGH_M) * ROUGH_M;
const wire = (zone: Zone, h: Great): WireGreat[] => h.all.filter((w) => w.about && w.trail.length > 1).map((w) => { const e = w.entity === null ? undefined : zone.enemies.get(w.entity); return { id: w.g.id, x: rough(w.x), z: rough(w.z), hp: e ? Math.round((e.hp / e.stats.maxHp) * 20) / 20 : 1 }; });
export function greatArrived(zone: Zone, p: PlayerEntity): void { const h = greats.get(zone); if (h) p.outbox.push({ t: 'great', list: wire(zone, h) }); }
/** It has fallen: everybody hears of it, and whoever was there keeps something. */
export function greatFell(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const w = greats.get(zone)?.all.find((o) => o.entity === e.id); if (!w) return;
  w.fallenIn = greatAbout(w.g, Date.now()).span; w.calledTill = 0; w.entity = null; w.about = false;
  const [first] = earners, others = earners.length - 1;
  news(zone, `${w.g.draft.name} has been killed in ${countryOf(w)}${first ? ` by ${first.name}${others > 0 ? ` and ${others} other${others > 1 ? 's' : ''}` : ''}` : ''}.`, 'great.fell');
}
/** What each of those finds who had a part in it: the best stuff there is, meat for a feast, and now and then the thing nobody else has. */
const KEEPS = { best: [4, 7], other: [2, 4], one: 0.14 } as const, WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' };
export function greatSpoils(e: EnemyEntity, p: PlayerEntity, rng: Rng): { items: ItemInstance[]; goods: Record<string, number> } | null {
  const g = greatOf(e.def.id); if (!g) return null;
  const between = ([a, b]: readonly [number, number]): number => a + Math.floor(rng() * (b - a + 1)), country = regionAt(e.move.x, e.move.z), goods: Record<string, number> = { game_meat: between([4, 8]), beast_bone: between([2, 4]), [frontMaterial(WEARS[p.classId], 3, country).id]: between(KEEPS.best) }, other = frontMaterial((['metal', 'timber', 'fibre', 'hide'] as const)[Math.floor(rng() * 4)]!, 3, country).id;
  goods[other] = (goods[other] ?? 0) + between(KEEPS.other);
  if (rng() >= KEEPS.one) return { items: [], goods };
  const [base, name] = g.keeps[p.classId], strength = Math.min(TOP_STRENGTH, e.level + 1);
  return { items: [{ ...rollItem(base, strength, 'legendary', rng, randomUUID(), { classId: p.classId, bind: 'pickup' }), name }], goods };
}
/** Dev: where they are. */
export const greatNow = (zone: Zone): { g: GreatOne; x: number; z: number; about: boolean; laid: boolean }[] => (greats.get(zone)?.all ?? []).map((w) => ({ g: w.g, x: w.x, z: w.z, about: w.about, laid: w.trail.length > 1 }));
/** Dev: it is about, whatever the clock says, and whoever has killed it has not. */
export function wakeGreat(zone: Zone, i: number): { x: number; z: number; name: string } | null { const w = greats.get(zone)?.all[i]; if (!w || w.trail.length < 2) return null; w.fallenIn = null; w.about = true; w.calledTill = Date.now() + GREAT_SPAN_MS; return { x: w.x, z: w.z, name: w.g.draft.name! }; }
