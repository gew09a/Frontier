import { CELL_M, type EnemyId } from '@frontier/shared';
import { SOLDIER_BODIES, builtOf, foeFor, landOf, levelOf, muster, outpostLook, thingsAt, postTier, viewKeyOf, wornBy, wornIn, yardOf, type OutpostDef, type OutpostId, type YardPost } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { createNpc, type EnemyEntity } from '../../../sim/entities.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { stir, type CellFigure, type CellLife, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { rouse, type Zone } from '../../../sim/zone.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { freshSoldier } from '../war/soldiers.ts';
import { giveRole, luckOf, nearestTo, type FrontWar } from '../war/state.ts';
import { emptyWire, frontIn, outpostSpawn, placeBy, postsOf, warOf, type Camp, type Front, type OutpostSpawn, type Spot } from './state.ts';

/** What stands at the outposts and who sits there, from the yards both sides of the wire have in common (shared outposts/yard.ts). */
const BUILD_M = 230, GONE_M = 420, /** So long after something has gone up or come down one still hears hammers. */ BUSY_MS = 12_000, NEVER_MS = 24 * 3_600_000;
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
    const side = holderOf(c), life = `${side}|${c.men.join()}|${side === 'theirs' ? postTier(f.plan, f.war, placeBy(f, d)) : ''}|${works(f, c) ? 1 : 0}`;
    if (life !== c.life) { c.life = life; stir(zone, d.x, d.z, 40); }
  }
}
const works = (f: FrontWar, c: Camp): boolean => f.zone.now < c.busyUntil;
/** As many as the rules count, the most needed places first. Who has fallen before our eyes is known already. */
function seat(f: FrontWar, o: Front, c: Camp): void {
  const side = holderOf(c), n = side ? yardOf(f.plan, c.d, side).posts.length : 0, want = Math.min(n, side ? Math.ceil(warOf(f).posts[c.d.id]!.men - 1e-6) : 0); while (c.men.length < n) c.men.push(0); c.men.length = Math.max(n, 0);
  let up = c.men.filter(Boolean).length; for (let i = c.men.length - 1; i >= 0 && up > want; i--) if (c.men[i]) { c.men[i] = 0; up--; } for (let i = 0; i < c.men.length && up < want; i++) if (!c.men[i]) { c.men[i] = ++o.ids; up++; }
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
  id: 'outposts',
  cell(cx, cz): CellLife | null {
    const o = frontIn(f.zone), spawns: CellSpawn[] = [], figures: CellFigure[] = []; if (!o) return null;
    for (const d of reaching(f, cx, cz)) {
      const c = o.camps.get(d.id), side = c && holderOf(c); if (!c || !side) continue; const y = yardOf(f.plan, d, side), busy = works(f, c);
      c.men.forEach((no, k) => { const p = y.posts[k]; if (!no || !p || Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz) return; if (side === 'theirs') spawns.push(theirs(f, c, no, k, p, y.fire, busy)); else figures.push(ours(f, c, no, k, p, busy)); });
    }
    return spawns.length + figures.length ? { spawns, figures } : null;
  },
  // What is hungry keeps away from where people have a fire, also while it is being fought over: nothing moves in behind the back of whoever has just thrown them out.
  owns: (x, z) => { const o = frontIn(f.zone); return o !== undefined && reaching(f, Math.floor(x / CELL_M), Math.floor(z / CELL_M)).some((d) => { const w = o.wires.get(d.id); return w !== undefined && (w.men > 0 || w.lvl > 0 || w.held !== undefined) && Math.hypot(d.x - x, d.z - z) < 52; }); },
});
/** Two at the fire are one fight, whoever stands watch another: nobody has to take all of them at once. */
function theirs(f: FrontWar, c: Camp, no: number, k: number, p: YardPost, fire: { x: number; z: number }, busy: boolean): OutpostSpawn {
  const { plan } = f, of = placeBy(f, c.d), tier = postTier(plan, f.war, of), level = levelOf(plan, of, tier, 'scout'), role = muster(tier, Math.max(3, c.men.length), false)[k % Math.max(3, c.men.length)]!, enemy = foeFor(role, level, luckOf(`${c.d.id}.${no}`), { land: landOf(of), man: k }) as EnemyId;
  const habit = p.doing === 'walk' ? {} : busy && p.doing === 'sit' && k > 0 ? { habit: { doing: HAMMERS[k % HAMMERS.length]!, x: p.x + Math.sin(p.yaw) * -1, z: p.z + Math.cos(p.yaw) * -1 } } : { habit: { doing: p.doing === 'sit' ? ('sit' as const) : ('watch' as const), ...(p.doing === 'sit' ? { x: fire.x, z: fire.z } : { x: p.x + Math.sin(p.yaw) * 6, z: p.z + Math.cos(p.yaw) * 6 }) } };
  return { key: `${c.d.id}.${no}`, outpost: c.d.id, man: k, stage: 0, enemy, worn: wornBy(plan, landOf(of), enemy, tier), x: p.x, z: p.z, level, roam: p.doing === 'watch' ? 1.5 : 0.8, respawnMs: NEVER_MS, ...habit, ...(p.route ? { route: p.route } : {}), ...({ camp: Math.round(c.d.x * 7919 + c.d.z * 104_729) * 8 + p.pack }) };
}
/** Earthworks are worth something to whoever sits in them. */
const STRONG = [1, 1.1, 1.25, 1.5, 1.8] as const;
function ours(f: FrontWar, c: Camp, no: number, k: number, p: YardPost, busy: boolean): CellFigure {
  const { d } = c, of = placeBy(f, d);
  return { key: `${d.id}.${no}`, make: (zone) => {
    const from = newcomer(c, no) ?? p, e = createNpc(zone.nextId(), 'guard', nameOfPerson(d.id, `${no}`), null, from.x, from.z, p.yaw, zone.collision, { body: SOLDIER_BODIES[no % SOLDIER_BODIES.length]! }); e.worn = wornIn('crude'); if (p.doing === 'sit') e.doing = busy && k > 0 ? HAMMERS[k % HAMMERS.length]! : 'sit';
    f.soldiers.set(e.id, freshSoldier({ post: { x: p.x, z: p.z, yaw: p.yaw }, route: p.route ?? null, node: null, convoy: null, outpost: d.id, man: k, strong: STRONG[Math.min(4, Math.floor(warOf(f).posts[d.id]!.built)) as 0] })); return giveRole(e, { job: 'soldier', node: of, key: `${d.id}.${no}` });
  } };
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
function newcomer(c: Camp, no: number): Spot | null { const i = c.come.findIndex((q) => q.after < no); return i < 0 ? null : c.come.splice(i, 1)[0]!; }
export function walkTo(zone: Zone, e: EnemyEntity, path: readonly { x: number; z: number }[], run: number, tag: string, aside = 0, yard: { x: number; z: number; from: number; to: number } | null = null): void {
  e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path.map((p) => ({ ...p }))], next: 1, aside, arrived: false, siege: tag, patrol: false, run, gate: 0, yard, prowlAt: 0 }; e.ai.doing = null; rouse(zone, e); e.awakeUntil = Infinity; if (e.threat.entries.size === 0) requestState(e, 'march');
}
/** One of ours who is gone for good, or one of theirs who has fallen: his place is free. */
export function leavesPlace(f: FrontWar, id: OutpostId, man: number): void { const c = frontIn(f.zone)?.camps.get(id); if (c) c.men[man] = 0; }
