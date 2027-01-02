import type { NpcEntity } from '../../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../../sim/zone.ts';
import { getUp } from '../../war/soldiers.ts';
import { nearestTo, type FrontWar, type Soldier } from '../../war/state.ts';
import { frontIn, type Camp } from '../state.ts';
import { belongs, fleshOf, isOurs, placesOf } from './men.ts';
import { cameAt } from './walls.ts';

/**
 * What our men do all day behind the line, and what they do when somebody comes at it. They look out, mend what is loose, are relieved from the fire; when it is called they run to where it
 * is, also from the next outposts; and whoever goes down is pulled back from the barricade and helped up, if somebody gets to him in time. Every one of them counts.
 */
type Man = { e: NpcEntity; s: Soldier };
const SEEN_M = 170, CALLS_M = 175, /** So long until the next one of an outpost is relieved. */ RELIEF_MS = [22_000, 45_000] as const, HELPS_M = 45, DRAG_M = 8, DRAG_MPS = 1.35, LIFTS_MS = 3500, CLIMBS_MPS = 2;
const nextAt = new WeakMap<Camp, number>(), called = new WeakMap<Camp, number>(), CALLS = ['Here they come! Everyone to the barricade!', 'Vhar! To the barricade, quickly!', 'They are attacking! Hold the line!'] as const;
const up = (m: Man): boolean => m.e.state !== 'dead', calm = (m: Man): boolean => m.e.state === 'idle' && m.s.foe === null && m.s.help === undefined && m.s.errand === undefined;

/** Once a second. */
export function tendOurMen(f: FrontWar): void {
  const { zone } = f, o = frontIn(zone); if (!o) return; const all = fleshOf(f);
  for (const c of o.camps.values()) {
    const men = all.get(c.d.id); if (!isOurs(c) || !men?.length) continue; care(f, c, men); if (nearestTo(zone, c.d.x, c.d.z) > SEEN_M) continue;
    if (c.foes.size) { called.set(c, zone.now); alarm(f, c, men, [...o.camps.values()].filter((q) => q !== c && isOurs(q) && Math.hypot(q.d.x - c.d.x, q.d.z - c.d.z) < CALLS_M).flatMap((q) => (all.get(q.d.id) ?? []).filter((m) => m.s.doing === 'sit').slice(0, 3)).slice(0, 5)); continue; }
    for (const m of men) if (m.s.errand?.for === 'alarm' && up(m) && m.s.foe === null && zone.now > m.s.errand.until) home(f, c, m);
    relieve(f, c, men); for (const m of men) fidget(zone, c, m);
  }
}
function home(f: FrontWar, c: Camp, m: Man): void { const from = m.s.outpost === c.d.id ? c : frontIn(f.zone)?.camps.get(m.s.outpost!), p = from && placesOf(f, from)[m.s.man ?? 0]; if (p) belongs(m.s, p, m.s.man ?? 0); else delete m.s.errand; }
/** Whoever sits, walks or stands too far off runs to where they come, and stands there in between the others. */
function alarm(f: FrontWar, c: Camp, own: readonly Man[], others: readonly Man[]): void {
  const { zone } = f, foes = [...c.foes].flatMap((id) => { const e = zone.enemies.get(id); return e && e.state !== 'dead' ? [e] : []; }); if (!foes.length) return;
  const mid = { x: foes.reduce((s, e) => s + e.move.x, 0) / foes.length, z: foes.reduce((s, e) => s + e.move.z, 0) / foes.length }, at = cameAt(f, c.d.id, mid); if (!at) return; const s = Math.sin(at.yaw), k = Math.cos(at.yaw), far = (m: Man): number => Math.hypot(m.e.move.x - at.x, m.e.move.z - at.z);
  const crier = own.find((m) => up(m) && far(m) < 60); if (crier && foes.length > 0 && !own.some((m) => m.s.errand?.for === 'alarm')) emitAt(zone, { e: 'say', id: crier.e.id, text: CALLS[Math.floor(zone.now / 1000) % CALLS.length]!, aside: true }, crier.e.move.x, crier.e.move.z);
  let n = own.filter((m) => m.s.errand?.for === 'alarm').length; const go = (m: Man, most: number): void => {
    if (!up(m) || m.s.help !== undefined || m.s.up !== undefined || m.s.errand?.for === 'alarm' || far(m) < 9 || n >= most) return; const i = n++, a = (i % 2 ? 1 : -1) * (1.1 + Math.floor(i / 2) * 1.5), row = i > 9 ? 1.3 : 0;
    m.s.errand = { for: 'alarm', until: zone.now + 20_000 }; m.s.route = null; m.s.doing = null; m.s.cover = { yaw: at.yaw, in: 1.8 + row }; m.s.post = { x: at.x + k * a - s * (4.5 + row), z: at.z - s * a - k * (4.5 + row), yaw: at.yaw };
  };
  const want = 4 + foes.length * 2; for (const m of [...own].sort((p, q) => far(p) - far(q))) go(m, want); for (const m of others) go(m, want + 4); for (const m of [...own, ...others]) if (m.s.errand?.for === 'alarm') m.s.errand.until = zone.now + 8000;
}
/** One who has stood for a while goes to the fire, and one who has sat there takes his place. */
function relieve(f: FrontWar, c: Camp, men: readonly Man[]): void {
  const { zone } = f, due = nextAt.get(c); if (due === undefined) { nextAt.set(c, zone.now + RELIEF_MS[0] * zone.rng()); return; } if (zone.now < due) return; nextAt.set(c, zone.now + RELIEF_MS[0] + (RELIEF_MS[1] - RELIEF_MS[0]) * zone.rng());
  const list = placesOf(f, c), of = (m: Man) => list[m.s.man ?? -1], a = pick(zone, men.filter((m) => calm(m) && of(m)?.doing === 'sit')), b = pick(zone, men.filter((m) => calm(m) && of(m)?.doing === 'watch')); if (!a || !b) return;
  const i = a.s.man!, k = b.s.man!, no = c.men[i]!; c.men[i] = c.men[k]!; c.men[k] = no; belongs(a.s, list[k]!, k); belongs(b.s, list[i]!, i); a.e.doing = null;
}
const pick = <T>(zone: Zone, l: readonly T[]): T | undefined => l[Math.floor(zone.rng() * l.length)];
/** Now and then he looks another way, or takes a hammer to what has come loose beside him. */
function fidget(zone: Zone, c: Camp, m: Man): void {
  const { s, e } = m; if (s.errand?.for === 'mends' && zone.now > s.errand.until) { const q = s.errand; delete s.errand; s.doing = null; s.post = { ...q.back! }; return; }
  if (!calm(m) || e.spd > 0 || s.doing !== null || s.up !== undefined && zone.rng() < 0.5) return; const r = zone.rng();
  if (r < 0.1 && s.cover) { e.doing = null; s.post.yaw = s.cover.yaw + (zone.rng() - 0.5) * 1.7; } else if (r < 0.125 && s.cover && s.cover.in < 3 && !s.cover.bow && s.up === undefined) { const back = { ...s.post }, a = (zone.rng() - 0.5) * 3; s.errand = { for: 'mends', until: zone.now + 11_000 + zone.rng() * 9000, back }; s.doing = 'hammer'; s.post = { x: back.x + Math.cos(s.cover.yaw) * a + Math.sin(s.cover.yaw) * 0.25, z: back.z - Math.sin(s.cover.yaw) * a + Math.cos(s.cover.yaw) * 0.25, yaw: s.cover.yaw }; } void c;
}
/** Whoever is down: the nearest who can leaves his place, pulls him back from the line, and gets him on his feet. */
function care(f: FrontWar, c: Camp, men: readonly Man[]): void {
  const { zone } = f;
  for (const d of men) {
    if (up(d)) continue; if (men.some((m) => up(m) && m.s.help?.id === d.e.id)) continue;
    const h = men.filter((m) => up(m) && m.s.help === undefined && m.s.up === undefined && Math.hypot(m.e.move.x - d.e.move.x, m.e.move.z - d.e.move.z) < HELPS_M && !(m.e.state === 'combat' && m.s.foe !== null && men.filter(up).length < 4)).sort((p, q) => Math.hypot(p.e.move.x - d.e.move.x, p.e.move.z - d.e.move.z) - Math.hypot(q.e.move.x - d.e.move.x, q.e.move.z - d.e.move.z))[0];
    if (h) { h.s.help = { id: d.e.id, gone: 0, at: 0 }; h.s.foe = null; h.s.route = null; h.s.doing = null; }
  }
  void c; void DRAG_M;
}
/** Every tick, for those who are pulling somebody back. */
export function drag(f: FrontWar, dt: number): void {
  const { zone } = f;
  for (const s of f.soldiers.values()) {
    const h = s.help; if (!h) continue; const d = zone.npcs.get(h.id), t = f.soldiers.get(h.id), done = (): void => { delete s.help; const c = frontIn(zone)?.camps.get(s.outpost!), p = c && placesOf(f, c)[s.man ?? 0]; if (p) belongs(s, p, s.man ?? 0); }; if (!d || !t || d.state !== 'dead') { done(); continue; }
    const e = [...f.soldiers].find(([, q]) => q === s)?.[0], me = e === undefined ? undefined : zone.npcs.get(e); if (!me || me.state === 'dead') { delete s.help; continue; }
    const out = t.cover?.yaw ?? s.cover?.yaw ?? d.move.yaw, m = Math.hypot(me.move.x - d.move.x, me.move.z - d.move.z); s.post = { x: d.move.x - Math.sin(out) * 0.9, z: d.move.z - Math.cos(out) * 0.9, yaw: out }; if (m > 1.7) {
      // Hemmed in where he stood at work (walk() finds no way at all and stands still): he climbs over what is in his way, or the other one would lie there until he is dead.
      if (me.spd === 0) { const by = Math.min(1, (CLIMBS_MPS * dt) / m); me.move.x += (s.post.x - me.move.x) * by; me.move.z += (s.post.z - me.move.z) * by; me.move.y = zone.collision.height(me.move.x, me.move.z); }
      continue;
    }
    t.downUntil = Math.max(t.downUntil, zone.now + 9000);
    if (h.gone < DRAG_M && t.cover) { const by = DRAG_MPS * dt; h.gone += by; const x = d.move.x - Math.sin(out) * by, z = d.move.z - Math.cos(out) * by; d.move.x = x; d.move.z = z; d.move.y = zone.collision.height(x, z); zone.grid.update(d); continue; }
    if (h.at === 0) { h.at = zone.now + LIFTS_MS; me.doing = 'dig'; } else if (zone.now >= h.at) { me.doing = null; getUp(f, d); const c = frontIn(zone)?.camps.get(t.outpost!), p = c && placesOf(f, c)[t.man ?? 0]; if (p) belongs(t, p, t.man ?? 0); done(); }
  }
}
