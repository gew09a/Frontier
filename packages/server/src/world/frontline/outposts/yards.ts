import { CELL_M, type EnemyId } from '@frontier/shared';
<<<<<<< HEAD
import { MESH, builtOf, chiefOf, foeFor, isCampGround, landOf, levelOf, muster, outpostLook, thingsAt, postTier, viewKeyOf, wornBy, yardOf, type OutpostDef, type OutpostId, type YardPost } from '@frontier/shared/frontline';
=======
import { CAMP_KEEPS, MESH, builtOf, foeFor, isCampGround, landOf, levelOf, muster, outpostLook, thingsAt, postTier, viewKeyOf, wornBy, yardOf, type OutpostDef, type OutpostId, type YardPost } from '@frontier/shared/frontline';
>>>>>>> n-invasion
import { buildOn } from '../../../sim/building.ts';
import type { EnemyEntity } from '../../../sim/entities.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { stir, type CellLife, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { rouse, type Zone } from '../../../sim/zone.ts';
import { luckOf, nearestTo, type FrontWar } from '../war/state.ts';
import { placesOf, stirOurs } from './ours/men.ts';
import { emptyWire, frontIn, outpostSpawn, placeBy, postsOf, warOf, type Camp, type Front, type OutpostSpawn, type Spot } from './state.ts';

/** What stands at the outposts and who sits there, from the yards both sides of the wire have in common (shared outposts/yard.ts). */
const BUILD_M = 230, GONE_M = 420, /** So long after something has gone up or come down one still hears hammers. */ BUSY_MS = 12_000, NEVER_MS = 24 * 3_600_000, /** With nobody of us so near nobody sees one man turn into another. */ ALONE_M = 110, LORD_MORE_LEVEL = 0.5;
/** Whose people sit there: whoever has it, or has just taken it. */
export const holderOf = (c: Camp): 'ours' | 'theirs' | null => c.wire.by ?? c.wire.held ?? null;

/** Those that may lie within `GONE_M` of somebody: by squares as wide as that, or sixty people would each be measured against more than a thousand of them every second. */
const squares = new WeakMap<object, Map<number, OutpostDef[]>>();
function aboutUs(f: FrontWar): ReadonlySet<OutpostDef> {
  const all = postsOf(f), at = (v: number): number => Math.floor(v / GONE_M) + 64; let m = squares.get(all); if (!m) { squares.set(all, m = new Map()); for (const d of all) { const k = at(d.x) * 128 + at(d.z), l = m.get(k); if (l) l.push(d); else m.set(k, [d]); } }
  const out = new Set<OutpostDef>(), seen = new Set<number>(); for (const p of f.zone.players.values()) { const cx = at(p.move.x), cz = at(p.move.z); if (seen.has(cx * 128 + cz)) continue; seen.add(cx * 128 + cz); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const d of m.get((cx + a) * 128 + cz + b) ?? []) out.add(d); } return out;
}
/** Once a second: which of them somebody is near, and who is there now. */
export function tendCamps(f: FrontWar, o: Front): void {
  const { zone } = f, about = aboutUs(f);
  for (const d of new Set([...about, ...[...o.camps.values()].map((c) => c.d)])) {
    let c = o.camps.get(d.id); const far = about.has(d) ? nearestTo(zone, d.x, d.z) : Infinity;
    if (!c) { if (far > BUILD_M) continue; const w = warOf(f).posts[d.id]!; o.camps.set(d.id, c = { d, wire: o.wires.get(d.id) ?? emptyWire(d.id), built: '', men: [], life: '', come: [], foes: new Set(), was: w.built, busyUntil: 0 }); }
    else if (far > GONE_M && c.foes.size === 0) { if (c.built && zone.land) buildOn(zone, `post:${d.id}`, null); o.camps.delete(d.id); continue; }
    c.wire = o.wires.get(d.id) ?? emptyWire(d.id); const w = warOf(f).posts[d.id]!; if (Math.abs(w.built - c.was) > 1e-4) { c.was = w.built; c.busyUntil = zone.now + BUSY_MS; }
    seat(f, o, c);
    const side = holderOf(c), life = `${side}|${c.men.join()}|${side === 'theirs' ? postTier(f.plan, f.war, placeBy(f, d)) : ''}|${works(f, c) ? 1 : 0}${side === 'theirs' && meets(f, d.id) ? 'm' : ''}`;
    if (life !== c.life) { c.life = life; if (side === 'ours') stirOurs(zone, c); stir(zone, d.x, d.z, 40); }
  }
}
/** They gather there to push back: whoever is more than it takes to keep the camp stands in ranks before the tents. */
const meets = (f: FrontWar, id: OutpostId): boolean => warOf(f).pushes?.some((p) => p.party?.at === id) === true;
const orderOf = (f: FrontWar, c: Camp, posts: readonly YardPost[]): readonly YardPost[] => { if (!posts.some((p) => p.rank) || !meets(f, c.d.id)) return posts; const own = posts.filter((p) => !p.rank); return [...own.slice(0, CAMP_KEEPS), ...posts.filter((p) => p.rank), ...own.slice(CAMP_KEEPS)]; };
const works = (f: FrontWar, c: Camp): boolean => f.zone.now < c.busyUntil;
/** As many as the rules count, the most needed places first. Who has fallen before our eyes is known already. */
function seat(f: FrontWar, o: Front, c: Camp): void {
  const side = holderOf(c), n = side === 'ours' ? placesOf(f, c).length : side ? yardOf(f.plan, c.d, side).posts.length : 0, want = Math.min(n, side ? Math.ceil(warOf(f).posts[c.d.id]!.men - 1e-6) : 0); while (c.men.length < n) c.men.push(0); c.men.length = Math.max(n, 0);
  const led = side === 'theirs' && c.wire.lvl >= 8 && !warOf(f).posts[c.d.id]!.fallen && isCampGround(f.plan, c.d), fresh: number[] = []; if (!led) delete c.chief;
  // Whoever commands there is the last to go.
  let up = c.men.filter(Boolean).length; for (let i = c.men.length - 1; i >= 0 && up > want; i--) if (c.men[i] && (c.men[i] !== c.chief || up === 1)) { c.men[i] = 0; up--; } for (let i = 0; i < c.men.length && up < want; i++) if (!c.men[i]) { c.men[i] = ++o.ids; fresh.push(o.ids); up++; }
  // He comes with the next who come, the first time as well; a camp that has only just become one has him as soon as nobody of us looks on.
  if (led && up > 0 && !c.men.includes(c.chief ?? -1)) { if (fresh.length) c.chief = fresh[0]!; else if (nearestTo(f.zone, c.d.x, c.d.z) > ALONE_M) c.men[c.men.findIndex(Boolean)] = c.chief = ++o.ids; }
}
/** Every tick, one new yard at most; what has changed goes at once. */
export function buildCamps(f: FrontWar, o: Front): void {
  if (!f.zone.land) return; let laid = false;
  for (const c of o.camps.values()) { const v = outpostLook(c.wire), key = viewKeyOf(v); if (key === c.built || (!c.built && laid)) continue; laid = true; const t = thingsAt(f.plan, c.d, v), was = c.built; c.built = key; if (t.structures.length || t.clears.length || was) buildOn(f.zone, `post:${c.d.id}`, t.structures.length || t.clears.length ? builtOf(t.structures, t.clears) : null); }
}

// ── Cell by cell ────────────────────────────────────────────────────────────────
const cells = new WeakMap<object, Map<number, OutpostDef[]>>(), keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
/** Those whose yard reaches into a cell. */
function reaching(f: FrontWar, cx: number, cz: number): readonly OutpostDef[] {
  const all = postsOf(f); let m = cells.get(all); if (!m) { cells.set(all, m = new Map()); for (const d of all) for (let x = Math.floor((d.x - 45) / CELL_M); x <= Math.floor((d.x + 45) / CELL_M); x++) for (let z = Math.floor((d.z - 45) / CELL_M); z <= Math.floor((d.z + 45) / CELL_M); z++) { const k = keyOf(x, z), l = m.get(k); if (l) l.push(d); else m.set(k, [d]); } }
  return m.get(keyOf(cx, cz)) ?? [];
}
const HAMMERS = ['hammer', 'dig', 'chop'] as const;
export const campLife = (f: FrontWar): LifeSource => ({
  id: 'outposts', /* The nearest of them lie in the ground of a place (war/people.ts, `home`), where nobody else's people are let in: without this theirs were counted there and nobody saw them. */ anywhere: true,
  cell(cx, cz): CellLife | null {
    const o = frontIn(f.zone), spawns: CellSpawn[] = []; if (!o) return null;
    for (const d of reaching(f, cx, cz)) {
      const c = o.camps.get(d.id), side = c && holderOf(c); if (!c || !side) continue; if (side === 'ours') continue; const y = yardOf(f.plan, d, side), busy = works(f, c);
      const at = orderOf(f, c, y.posts); c.men.forEach((no, k) => { const p = at[k]; if (!no || !p || Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz) return; spawns.push(theirs(f, c, no, k, p, y.fire, busy)); });
    }
    return spawns.length ? { spawns } : null;
  },
  // What is hungry keeps away from where people have a fire, also while it is being fought over: nothing moves in behind the back of whoever has just thrown them out.
  owns: (x, z) => { const o = frontIn(f.zone); return o !== undefined && reaching(f, Math.floor(x / CELL_M), Math.floor(z / CELL_M)).some((d) => { const w = o.wires.get(d.id); return w !== undefined && (w.men > 0 || w.lvl > 0 || w.held !== undefined) && Math.hypot(d.x - x, d.z - z) < 52; }); },
});
/** Two at the fire are one fight, whoever stands watch another: nobody has to take all of them at once. */
function theirs(f: FrontWar, c: Camp, no: number, k: number, p: YardPost, fire: { x: number; z: number }, busy: boolean): OutpostSpawn {
  const { plan } = f, of = placeBy(f, c.d), tier = postTier(plan, f.war, of), level = levelOf(plan, of, tier, 'scout') - (tier === 0 && !isCampGround(plan, c.d) ? MESH.node.weaker : 0), role = muster(tier, Math.max(3, c.men.length), false)[k % Math.max(3, c.men.length)]!, enemy = foeFor(role, level, luckOf(`${c.d.id}.${no}`), { land: landOf(of), man: k }) as EnemyId;
  const chief = no === c.chief ? chiefOf(c.d.id, Math.floor(c.wire.lvl / 4)) : null; if (chief) return { key: `${c.d.id}.${no}`, outpost: c.d.id, man: k, stage: 0, chief: true, enemy: chief.enemy, worn: wornBy(plan, landOf(of), chief.enemy, tier, 2), x: p.x, z: p.z, level: level + LORD_MORE_LEVEL, roam: 0.8, respawnMs: NEVER_MS, habit: { doing: 'watch', x: p.x + (fire.x - p.x) * 2, z: p.z + (fire.z - p.z) * 2 }, ...({ camp: Math.round(c.d.x * 7919 + c.d.z * 104_729) * 8 + p.pack }) };
  const habit = p.doing === 'walk' ? {} : busy && p.doing === 'sit' && k > 0 ? { habit: { doing: HAMMERS[k % HAMMERS.length]!, x: p.x + Math.sin(p.yaw) * -1, z: p.z + Math.cos(p.yaw) * -1 } } : { habit: { doing: p.doing === 'sit' ? ('sit' as const) : ('watch' as const), ...(p.doing === 'sit' ? { x: fire.x, z: fire.z } : { x: p.x + Math.sin(p.yaw) * 6, z: p.z + Math.cos(p.yaw) * 6 }) } };
  return { key: `${c.d.id}.${no}`, outpost: c.d.id, man: k, stage: 0, enemy, worn: wornBy(plan, landOf(of), enemy, tier), x: p.x, z: p.z, level, roam: p.rank ? 0.2 : p.doing === 'watch' ? 1.5 : 0.8, respawnMs: NEVER_MS, ...habit, ...(p.route ? { route: p.route } : {}), ...({ camp: Math.round(c.d.x * 7919 + c.d.z * 104_729) * 8 + p.pack }) };
}
/** Every tick while somebody is expected: whoever of theirs has just been put on his place comes from where he was seen last, on foot. */
export function walkIn(zone: Zone, o: Front): void {
  let due = o.walking.size > 0; for (const c of o.camps.values()) if (c.come.length) { c.come = c.come.filter((q) => q.until > zone.now); due ||= c.come.length > 0; } if (!due) return;
  for (const s of zone.slots) {
    const q = s.entityId === null ? null : outpostSpawn(s.spawn), c = q && o.camps.get(q.outpost), e = q ? zone.enemies.get(s.entityId!) : undefined; if (!q || !c || !e || e.state === 'dead') continue;
    if (o.walking.has(e.id)) { if (e.march?.arrived) { o.walking.delete(e.id); e.march = null; e.home.x = q.x; e.home.z = q.z; e.awakeUntil = 0; requestState(e, 'idle'); } continue; }
    const from = c.come.length && e.march === null ? newcomer(c, Number(q.key.slice(q.key.indexOf('.') + 1))) : null; if (!from || Math.hypot(from.x - q.x, from.z - q.z) < 3) continue;
    e.move.x = from.x; e.move.z = from.z; e.move.y = zone.collision.height(from.x, from.z); zone.grid.update(e); walkTo(zone, e, [{ x: q.x, z: q.z }], 2.4, 'outpost:in'); o.walking.add(e.id);
  }
  for (const id of o.walking) if (!zone.enemies.has(id)) o.walking.delete(id);
}
/** Where somebody with this number has come from, if he is one of those who have just arrived. */
export function newcomer(c: Camp, no: number): Spot | null { const i = c.come.findIndex((q) => q.after < no); return i < 0 ? null : c.come.splice(i, 1)[0]!; }
export function walkTo(zone: Zone, e: EnemyEntity, path: readonly { x: number; z: number }[], run: number, tag: string, aside = 0, yard: { x: number; z: number; from: number; to: number } | null = null): void {
  e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path.map((p) => ({ ...p }))], next: 1, aside, arrived: false, siege: tag, patrol: false, run, gate: 0, yard, prowlAt: 0 }; e.ai.doing = null; rouse(zone, e); e.awakeUntil = Infinity; if (e.threat.entries.size === 0) requestState(e, 'march');
}
/** One of ours who is gone for good, or one of theirs who has fallen: his place is free. */
export function leavesPlace(f: FrontWar, id: OutpostId, man: number): void { const c = frontIn(f.zone)?.camps.get(id); if (c) c.men[man] = 0; }
