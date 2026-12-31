import { CELL_M, OUT_OF_SIGHT_M } from '@frontier/shared';
import { SOLDIER_BODIES, builtOf, holds, homeOf, idsOf, nodeOf, onRound, ourWorks, oursAt, phasesOf, roundsOf, spotsOf, whose, wornIn, type NodeId, type OurWork, type Round } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { createNpc, type NpcEntity } from '../../../sim/entities.ts';
import { addLife, stir, type CellFigure } from '../../../sim/regions.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { freshSoldier, walk } from '../war/soldiers.ts';
import { giveRole, luckOf, nearestTo, type FrontWar, type Role } from '../war/state.ts';

/**
 * Our side of the border, for whoever is near enough: a line of our own that is never quite finished, posts before their gates, soldiers in both; and on the
 * ground of a place that is ours, instead of those who went about there before, our own patrols, woodcutters, hunters, carts and a herd.
 */
const BUILD_M = 230, GONE_M = 420, SPOTS_M = 1300;
interface Walker { side: number; aside: number; behind: number; stand?: { x: number; z: number; yaw: number } }
interface Party { r: Round; at: number; flesh: Map<number, Walker> | null; cart: number | null }
interface Ours { /** What lies about where people work, by place: whose it is (spots.ts). */ spots: Map<NodeId, 'ours' | 'theirs'>; works: Map<string, OurWork>; key: string; built: Set<string>; parties: Map<string, Party>; at: number; stepAt: number }
const mine = new WeakMap<Zone, Ours>();
const nameOf = (w: OurWork): string => `ours:${w.stretch.id}:${w.of}:${w.kind}`;

export function beginOurs(f: FrontWar): void {
  const o: Ours = { spots: new Map(), works: new Map(), key: '', built: new Set(), parties: new Map(), at: f.zone.now, stepAt: 0 }; mine.set(f.zone, o);
  addLife(f.zone, {
    id: 'our line',
    cell(cx, cz) {
      const figures: CellFigure[] = []; for (const w of o.works.values()) {
        if (Math.hypot(w.stretch.x - (cx + 0.5) * CELL_M, w.stretch.z - (cz + 0.5) * CELL_M) > w.stretch.r + 200) continue; const seed = nodeOf(f.plan, w.of).seed;
        ourWorks(w).posts.forEach((p, i) => {
          if (Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz) return; const key = `${nameOf(w)}/${p.key}`, role: Role = { job: p.look === 'soldier' ? 'soldier' : 'folk', node: w.of, key };
          figures.push({ key, make: (zone) => { const e = createNpc(zone.nextId(), p.look === 'soldier' ? 'guard' : 'person', nameOfPerson(seed, key), null, p.x, p.z, p.yaw, zone.collision, { body: p.look === 'soldier' ? SOLDIER_BODIES[i % SOLDIER_BODIES.length]! : p.look }); if (p.doing) e.doing = p.doing; if (p.look === 'soldier') { e.worn = wornIn('crude'); f.soldiers.set(e.id, freshSoldier({ post: { x: p.x, z: p.z, yaw: p.yaw }, route: p.route ?? null, node: w.of, convoy: null })); } return giveRole(e, role); } });
        });
      }
      return figures.length ? { figures } : null;
    },
    // Nothing hungry sits where somebody hammers.
    owns: (x, z) => [...o.works.values()].some((w) => Math.hypot(w.stretch.x - x, w.stretch.z - z) < w.stretch.r + 100 && ourWorks(w).posts.some((p) => Math.hypot(p.x - x, p.z - z) < 38)),
  });
}

/** Every tick. */
export function tendOurs(f: FrontWar): void {
  const { zone } = f, o = mine.get(zone); if (!o) return; const dt = Math.min(1000, zone.now - o.at) / 1000; o.at = zone.now;
  for (const p of o.parties.values()) if (p.flesh) march(f, p, dt);
  if (zone.now < o.stepAt) return; o.stepAt = zone.now + 1000;
  const of = phasesOf(f.war), key = idsOf(f.plan).map((id) => Number(holds(of(id)))).join('');
  if (key !== o.key) { o.key = key; const was = o.works; o.works = new Map(oursAt(f.plan, of).map((w) => [nameOf(w), w])); for (const [n, w] of [...was, ...o.works]) if (was.has(n) !== o.works.has(n)) { if (o.built.delete(n)) buildOn(zone, n, null); stir(zone, w.stretch.x, w.stretch.z, w.stretch.r + 140); } }
  let laid = false; for (const [n, w] of o.works) { const d = nearestTo(zone, w.stretch.x, w.stretch.z) - w.stretch.r; if (o.built.has(n)) { if (d > GONE_M) { o.built.delete(n); buildOn(zone, n, null); } } else if (d < BUILD_M && !laid && zone.land) { laid = true; o.built.add(n); const q = ourWorks(w); buildOn(zone, n, builtOf(q.structures, q.clears)); } }
  for (const id of idsOf(f.plan)) { const d = nodeOf(f.plan, id), near = nearestTo(zone, d.x, d.z) < SPOTS_M, side = !near ? undefined : id === homeOf(f.plan).id || holds(of(id)) ? 'ours' : 'theirs', was = o.spots.get(id); if (side === was || (side && laid) || !zone.land) continue; if (side) { laid = true; o.spots.set(id, side); } else o.spots.delete(id); const q = side && spotsOf(f.plan, id, side); buildOn(zone, `spots:${id}`, q ? builtOf(q.structures, q.clears) : null); }
  about(f, o);
}

// ── Who is about on our ground ──────────────────────────────────────────────────
type Who = readonly (readonly [look: string, aside: number, behind: number])[];
const SOLDIER = 'soldier', PATROL: Who = [[SOLDIER, -0.9, 0], [SOLDIER, 0.9, 0.2], [SOLDIER, 0, 2.4]], HUNTERS: Who = [['folk_huntress', 0, 0], ['folk_trapper', 1.3, 1.8]], CART: Who = [['folk_carter', 1.9, -2.6], ['folk_peddler', -2, 1.4], [SOLDIER, 0.6, 6.5]];
/** Those who work somewhere: who, how far to the side and ahead of the middle, and at what. */
const WORK: readonly (readonly (readonly [look: string, x: number, z: number, doing: 'chop' | 'hammer' | 'dig' | 'talk' | 'graze' | 'sit'])[])[] = [
  [['folk_miner', 1.6, 0.4, 'chop'], ['folk_farmer', -1.7, 0.9, 'chop'], ['folk_carter', 0.4, -3.2, 'talk'], ['front_ox', 4.6, -2.6, 'graze']],
  [['front_ox', 2.2, 1.5, 'graze'], ['front_ox_dark', -2.8, 2.4, 'graze'], ['front_ox', -4.6, -2, 'graze'], ['front_ox_dark', 5.2, -2.8, 'graze'], ['front_ox', 0.6, -5.4, 'graze'], ['folk_child', 0.4, 4.4, 'sit'], ['folk_farmwife', -1.4, 5, 'talk']],
  [['folk_miner', 0, 1.6, 'dig'], ['folk_reeve', -2.2, 0, 'talk'], ['folk_miner', 2, -0.6, 'dig'], [SOLDIER, 0.4, -3.6, 'talk']],
];
const LOOKOUT: (typeof WORK)[number] = [[SOLDIER, 2, 0.8, 'sit'], ['folk_corporal', -1.6, 1.4, 'sit'], [SOLDIER, 0.4, 4.2, 'talk']];
const MPS: Readonly<Partial<Record<Round['kind'], number>>> = { patrol: 1.9, hunters: 2.2, porters: 1.8, gang: 0, watch: 0 }, APPEAR_M = OUT_OF_SIGHT_M, VANISH_M = OUT_OF_SIGHT_M + 40, spot = { x: 0, z: 0, yaw: 0, next: 1, back: false };
const numberOf = (r: Round): number => Number(/\d+$/.exec(r.id)?.[0] ?? 0);
/** At home on the first evening the camp itself has few enough people: two on their round, and whoever fells timber. */
const comes = (f: FrontWar, r: Round): boolean => MPS[r.kind] !== undefined && (r.of !== homeOf(f.plan).id || MPS[r.kind] === 0 || r.id.endsWith('patrol0')) && !(r.to && !holds(phasesOf(f.war)(r.to)));
function about(f: FrontWar, o: Ours): void {
  const { zone, plan } = f, of = phasesOf(f.war);
  for (const id of idsOf(plan)) {
    const d = nodeOf(plan, id), gone = !holds(of(id)) && id !== homeOf(plan).id;
    if (gone) { for (const [k, p] of o.parties) if (p.r.of === id) { put(f, p); o.parties.delete(k); } continue; }
    if (nearestTo(zone, d.x, d.z) > 1500) continue;
    for (const r of roundsOf(plan, id)) {
      if (!comes(f, r)) continue; let p = o.parties.get(r.id); if (!p) o.parties.set(r.id, p = { r, at: luckOf(`${r.id} ours`) * r.length * 2, flesh: null, cart: null });
      if (!p.flesh) p.at += MPS[r.kind]!; const q = onRound(r, MPS[r.kind] === 0 ? 0 : p.at, spot), far = nearestTo(zone, q.x, q.z);
      if (p.flesh && far > VANISH_M) put(f, p); else if (!p.flesh && far < APPEAR_M && !(f.war.front && whose(plan, f.war, q.x, q.z) === 'theirs') && (zone.land?.warm(q.x, q.z, 14, 1) ?? 0) === 0) appear(f, p);
    }
  }
}
function put(f: FrontWar, p: Party): void { for (const id of p.flesh?.keys() ?? []) { f.soldiers.delete(id); removeEntity(f.zone, id); } if (p.cart !== null) removeEntity(f.zone, p.cart); p.flesh = null; p.cart = null; }
function appear(f: FrontWar, p: Party): void {
  const { zone } = f, { r } = p, q = onRound(r, MPS[r.kind] === 0 ? 0 : p.at, { ...spot }), c = Math.cos(q.yaw), s = Math.sin(q.yaw), seed = nodeOf(f.plan, r.of).seed; p.flesh = new Map();
  const add = (look: string, x: number, z: number, yaw: number, key: string, w: Walker): NpcEntity => {
    const beast = look.startsWith('front_ox'), e = createNpc(zone.nextId(), look === SOLDIER ? 'guard' : 'person', beast ? 'Ox' : nameOfPerson(seed, `${r.id}/${key}`), null, x, z, yaw, zone.collision, { body: look === SOLDIER ? SOLDIER_BODIES[Math.floor(luckOf(`${r.id}${key}`) * SOLDIER_BODIES.length)]! : look }); e.awakeUntil = Infinity; giveRole(e, { job: look === SOLDIER ? 'soldier' : 'folk', node: r.of, key: `${r.id}/${key}` });
    if (look === SOLDIER) { e.worn = wornIn('crude'); f.soldiers.set(e.id, freshSoldier({ post: { x, z, yaw }, node: null, convoy: MPS[r.kind] === 0 ? null : NOBODYS })); } addEntity(zone, e); p.flesh!.set(e.id, w); return e;
  };
  if (MPS[r.kind] === 0) { (r.kind === 'watch' ? LOOKOUT : WORK[numberOf(r) % WORK.length]!).forEach(([look, x, z, doing], i) => { const X = q.x + c * x + s * z, Z = q.z - s * x + c * z, yaw = doing === 'graze' ? i * 2.1 : Math.atan2(q.x - X, q.z - Z), e = add(look, X, Z, yaw, `${i}`, { side: 0, aside: 0, behind: 0, stand: { x: X, z: Z, yaw } }); if (look !== SOLDIER) e.doing = doing; }); return; }
  (r.kind === 'patrol' ? PATROL : r.kind === 'hunters' ? HUNTERS : CART).forEach(([look, aside, behind], i) => { const b = onRound(r, p.at - behind, { ...spot }); add(look, b.x + Math.cos(b.yaw) * aside, b.z - Math.sin(b.yaw) * aside, b.yaw, `${i}`, { side: 0, aside, behind }); });
  if (r.kind === 'porters') { const e = createNpc(zone.nextId(), 'thing', 'Settlers\' Cart', null, q.x, q.z, q.yaw, zone.collision, { body: 'front_team_1' }); e.kind = 'object'; e.wire.k = 'object'; e.awakeUntil = Infinity; addEntity(zone, e); p.cart = e.id; }
}
/** No wagon of the war's: his place moves on all the same (war/soldiers.ts). */
const NOBODYS = -1;
function march(f: FrontWar, p: Party, dt: number): void {
  const { zone } = f, mps = MPS[p.r.kind]!; if (mps === 0) return; let busy = false; for (const id of p.flesh!.keys()) if (zone.npcs.get(id)?.state === 'combat') busy = true;
  if (!busy) p.at += mps * dt;
  for (const [id, w] of p.flesh!) {
    const e = zone.npcs.get(id); if (!e) { p.flesh!.delete(id); continue; } const q = onRound(p.r, p.at - w.behind, spot), x = q.x + Math.cos(q.yaw) * w.aside, z = q.z - Math.sin(q.yaw) * w.aside, s = f.soldiers.get(id);
    if (s) { s.post.x = x; s.post.z = z; s.post.yaw = q.yaw; } else if (e.state !== 'dead') walk(zone, e, w, x, z, Math.min(3.4, mps + Math.hypot(x - e.move.x, z - e.move.z) * 0.6), 0.15);
  }
  const e = p.cart === null ? undefined : zone.npcs.get(p.cart); if (!e) return; const q = onRound(p.r, p.at, spot), t = Math.atan2(Math.sin(q.yaw - e.move.yaw), Math.cos(q.yaw - e.move.yaw)); e.move.x = q.x; e.move.z = q.z; e.move.y = zone.collision.height(q.x, q.z); e.move.yaw += Math.max(-0.08, Math.min(0.08, t)); e.spd = busy ? 0 : mps;
}
/** For whoever wants to know (tests, /line meet). */
export const ourPartiesNear = (f: FrontWar, x: number, z: number, m: number): { id: string; x: number; z: number; flesh: boolean }[] => [...mine.get(f.zone)?.parties.values() ?? []].map((p) => { const q = onRound(p.r, MPS[p.r.kind] === 0 ? 0 : p.at, spot); return { id: `ours ${p.r.id}`, x: q.x, z: q.z, flesh: p.flesh !== null }; }).filter((p) => Math.hypot(p.x - x, p.z - z) < m);
