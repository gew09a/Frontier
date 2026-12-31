import * as THREE from 'three';
import { contRoadDistance, hashString, resolveCollisions, depthAt, mulberry32 } from '@frontier/shared';
import { COMING, beforeLight, inTheLight, FRONT_HOME, FRONT_PLAN, EVERY_MS, GONE_MS, STEP_OUT, walked, comingNow, comesAt, comingGroup, comingKind, folkAt, isLaid, layout, lengthOf, portalFeet, ringAt, waysOver, type Coming, type ComingGroup, type Comer, type Foot, type FrontExtra, type Load, type NodeLayout, type Ways } from '@frontier/shared/frontline';
import type { GameContext, GameModule } from '../../../contracts.ts';
import { frontGround } from '../../../game/frontGround.ts';
import { landCollision } from '../../../game/landCollision.ts';
import { wallNow } from '../../../wallClock.ts';
import { PLAIN } from '../../graphics.ts';
import { portalStir } from '../portal.ts';
import { expectAll } from '../../characters/index.ts';
import { createFigure, descOf, type Figure, type Stage } from './figure.ts';
import { loadMesh } from './loads.ts';

/**
 * The camp at the portal, full of people: those who build, cook, wait and run about there (the layout says who and where: shared layouts/refuge.ts), and every few minutes
 * those who come through (shared refuge/arrivals.ts). All of it is made up in the browser out of the hour and the layout, so everybody sees the same, and the server has
 * no work with it. Whoever arrives finds a few of them at once and the rest within a minute, one body at a time; a machine without a graphics card gets half.
 */
const P = FRONT_PLAN.portal, NEAR_M = 125, GONE_M = 160, MADE_AFTER_S = 1.5, /** Seconds between two who are made: while the camp fills, and for a group that is about to come. */ FILL_S = 1.6, AHEAD_S = 0.22, READY_MS = 9000;
/** So many of those who stay. With whoever the server has there and a group just out of the light it is about sixty figures from wherever one looks (shared test frontRefuge). */
const STAY = PLAIN ? 20 : 44, /** Whoever looks over the whole camp from its edge sees more: then the least important ones far off go, and come back when there is room. */ IN_VIEW = PLAIN ? 34 : 60, ROOM = 8, FAR_OFF_M = 32;
/** Nobody goes nearer to those one talks to. */
const KEEP_M = 2.1, WAYS_M = 88;
/** What one is gone behind, and how far behind its middle. */
const HIDES: Readonly<Record<string, number>> = { refuge_tent: 2.9, refuge_house_2: 4.2, refuge_house_3: 4.2, refuge_house_4: 4.2, front_wagon: 3.2, free_shelter: 3, longhouse: 7, smithy: 6, cottage: 4.2, cart: 2.4 };
const at = (right: number, ahead: number): Foot => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return { x: P.x + c * right + s * ahead, z: P.z - s * right + c * ahead }; };
/** To look at them without waiting for the hour, on a developer's machine: `?coming=wounded` moves the clock of those who come so that such a group steps out some seconds after the camp is there. */
const askedFor = (): Coming | undefined => (import.meta.env.DEV ? COMING.find((k) => k === new URLSearchParams(location.search).get('coming')) : undefined);
const clamp = (v: number): number => Math.max(0, Math.min(1, v));

/** One of those who stay. */
interface Stayer { readonly extra: FrontExtra; readonly f: Figure[]; between: THREE.Object3D | null; way: (readonly Foot[])[] | null; leg: number; m: number; rest: number; going: boolean; leaving: boolean }
/** Those who are coming through. */
interface Crossing { g: ComingGroup; comers: readonly Comer[]; f: (Figure | null)[]; between: THREE.Object3D | null; ways: (readonly Foot[] | null)[]; made: number; readonly dice: () => number; hides: { x: number; z: number; a: number }[] | null; readonly taken: number[]; tries: number }

export function createRefuge(ctx: GameContext): GameModule {
  const { scene, camera, state } = ctx, home = FRONT_HOME, spot = { x: 0, z: 0, yaw: 0, done: false }, clip = new THREE.Matrix4();
  const stage: Stage & { frame: number; frameS: number } = { scene, ground: ctx.groundHeight, eye: { x: 0, z: 0 }, frustum: new THREE.Frustum(), frame: 0, frameS: 1 / 60 };
  const stayers = new Map<string, Stayer>(); let coming: Crossing | null = null, ways: Ways | null = null, plan: NodeLayout | null = null, wanted: readonly FrontExtra[] = [], look = 0, looked = 0, next = MADE_AFTER_S, ahead = 0, last = -1, was = 0, clock = 0, moved = 0, asked: Coming | undefined;
  const talkers = folkAt(home.id), feet = portalFeet(P);

  const usable = (): Ways => ways ??= waysOver({ x: P.x + 26, z: P.z + 12 }, WAYS_M, (x, z) => { if (depthAt(x, z) > 0.2 || inTheLight(P, x, z) || talkers.some((q) => Math.hypot(q.x - x, q.z - z) < KEEP_M) || feet.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.4)) return true; const q = resolveCollisions(landCollision(), x, z, 0.45); return Math.hypot(q.x - x, q.z - z) > 0.12; });
  /** What the camp is like now, and who should be there. */
  const see = (): void => {
    const now = frontGround.look(home.id); if (!now || !isLaid(home)) return; const l = layout(home, now.state, now.more); if (l === plan && looked++ % 20) return;
    if (l !== plan) { plan = l; ways = null; for (const s of stayers.values()) if (!l.extras.includes(s.extra)) s.leaving = true; }
let n = 0; wanted = [...l.extras].sort((a, b) => a.rank - b.rank).filter((q) => (n += q.two ? 2 : 1) <= STAY);
    expectAll([...wanted.map((q) => descOf({ look: q.look, who: hashString(q.key) % 3 })), ...comingGroup(Math.floor(comingNow(wallNow() + moved).next / EVERY_MS)).comers.map(descOf)]);
  };

  /** So many figures are in the picture, whoever put them there; at most one is sent away or called back each time. */
  const held = new Set<string>(), eyed = new THREE.Vector3(), seen = (x: number, y: number, z: number): boolean => Math.hypot(x - stage.eye.x, z - stage.eye.z) < 90 && stage.frustum.containsPoint(eyed.set(x, y + 1, z));
  const thin = (): void => {
    let n = 0; for (const e of state.entities.values()) if (e.kind === 'npc' && seen(e.x, e.y, e.z)) n++; for (const b of coming?.f ?? []) if (b && b.there > 0 && seen(b.x, b.y, b.z)) n++; const mine = [...stayers.values()].filter((s) => !s.leaving && seen(s.f[0]!.x, s.f[0]!.y, s.f[0]!.z)); n += mine.length;
    if (n > IN_VIEW) { const go = mine.filter((s) => Math.hypot(s.f[0]!.x - stage.eye.x, s.f[0]!.z - stage.eye.z) > FAR_OFF_M).sort((a, b) => b.extra.rank - a.extra.rank).slice(0, Math.min(4, n - IN_VIEW)); for (const s of go) { s.leaving = true; held.add(s.extra.key); } } else if (n < IN_VIEW - ROOM && held.size) held.delete(held.values().next().value!);
  };
  // ── Those who stay ──
  const settle = (q: FrontExtra): void => {
    /* The same three of each trade, drawn together. */ const who = hashString(q.key) % 3, make = (look: string, k: number, load?: Load): Figure => createFigure(stage, { look, who: who + k, ...(q.size ? { size: q.size } : {}), ...(load ? { load } : {}) }, q), f = [make(q.look, 0, q.two ? undefined : q.load)]; if (q.two) f.push(make('villager', 1));
    const between = q.two && q.load ? loadMesh(q.load) : null; if (between) scene.add(between); const s: Stayer = { extra: q, f, between, way: null, leg: 0, m: 0, rest: 0, going: false, leaving: false }; for (const b of f) b.there = 0;
    if (q.way) { const w = usable(), legs = q.way.map((a, i) => w.find(a, q.way![(i + 1) % q.way!.length]!)); if (legs.every((l) => l !== null)) s.way = legs as (readonly Foot[])[]; } if (q.doing !== 'stand') f[0]!.busy(q.doing); stayers.set(q.key, s);
  };
  const live = (s: Stayer, dt: number): void => {
    const { extra: q, f } = s;
    if (s.way) {
      const leg = s.way[s.leg % s.way.length]!, L = lengthOf(leg), pace = q.runs ? 2.7 : q.load === 'beam' ? 1.05 : 1.2, apart = q.two ? 2.6 : 0;
      if (!s.going && (s.rest -= dt) <= 0) { s.going = true; s.m = 0; for (const b of f) b.busy(null); }
      if (s.going) { s.m += pace * dt; if (s.m >= L + apart * 0) { s.going = false; s.leg++; s.rest = q.runs ? 1.2 + ((s.leg * 7) % 5) * 0.9 : 4 + ((s.leg * 5) % 4) * 1.5; if (q.runs) f[0]!.busy('play'); else if (q.two) for (const b of f) b.busy(null); else f[0]!.busy('talk'); } }
      f.forEach((b, i) => { const back = i * apart; walked(leg, s.m - back, 0, spot); if (s.m < back) { /* He is still on the last stretch of the way before. */ const was = s.way![(s.leg + s.way!.length - 1) % s.way!.length]!; walked(was, lengthOf(was) - (back - s.m), 0, spot); } b.to(spot.x, spot.z, spot.yaw, s.going ? pace : 0, dt); });
    } else f[0]!.to(q.x, q.z, q.yaw, 0, dt);
    if (s.between && f[1]) join(s.between, f[0]!, f[1], 0.82);
    for (const b of f) { b.there = clamp(b.there + (s.leaving ? -dt / 0.6 : dt / 0.9)); b.update(dt); } if (s.between) s.between.visible = f[0]!.there > 0.5;
    if (s.leaving && f[0]!.there <= 0) { drop(s); stayers.delete(q.key); }
  };
  const drop = (s: { f: (Figure | null)[]; between: THREE.Object3D | null }): void => { for (const b of s.f) b?.dispose(); s.between?.removeFromParent(); };
  /** What two carry hangs between them: at so much of their height, from him who goes behind to him who goes ahead. */
  const join = (m: THREE.Object3D, a: Figure, b: Figure, k: number): void => { const ya = a.y + a.height * k, yb = b.y + b.height * k, dx = a.x - b.x, dz = a.z - b.z, side = k > 0.7 ? 0.2 : 0, yaw = Math.atan2(dx, dz); m.position.set((a.x + b.x) / 2 + Math.cos(yaw) * side, (ya + yb) / 2, (a.z + b.z) / 2 - Math.sin(yaw) * side); m.rotation.set(Math.atan2(yb - ya, Math.hypot(dx, dz) || 1), yaw, 0, 'YXZ'); };

  // ── Those who come ──
  const begin = (n: number): Crossing => { const g = comingGroup(n), comers = PLAIN ? g.comers.filter((c, i) => i < Math.max(4, Math.ceil(g.comers.length / 2)) || c.load === 'litter') : g.comers; return { g, comers, f: comers.map(() => null), between: null, ways: [], made: 0, dice: mulberry32(n * 31 + 7), hides: null, taken: [], tries: 0 }; };
  /** Where each party goes: behind something, and no two of them the same way. One way for each picture at most, because finding one takes a millisecond or two; false: there is more to find. */
  const scatter = (c: Crossing): boolean => {
    const p = c.ways.length; if (p >= c.g.leaves.length) return true; const w = usable(), q = c.comers.find((o) => o.party === p), a = at(q?.stop[0] ?? 0, q?.stop[1] ?? 7);
    if (c.g.kind === 'squad') { /* Out by the roads, not back to where they have come from. */ const gates = ringAt(home).gates.filter((q) => contRoadDistance(q.x, q.z) < 2), g = gates[c.g.n % Math.max(1, gates.length)], out = g ? { x: g.x + Math.sin(g.yaw) * 34, z: g.z + Math.cos(g.yaw) * 34 } : at(20, 80), to = g ? w.find(a, g) : null, on = g ? w.find(g, out) : w.find(a, out); c.ways.push(to && on ? [...to, ...on.slice(1)] : to ?? on); return true; }
    c.hides ??= (plan?.structures ?? []).flatMap((o) => { const m = HIDES[o.kind], dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); return m === undefined || beforeLight(P, o.x, o.z) < 6 || d < 17 || d > 78 ? [] : [{ x: o.x + (dx / d) * m, z: o.z + (dz / d) * m, a: Math.atan2(dx, dz) }]; });
    const h = c.hides[Math.floor(c.dice() * c.hides.length)]; if (!h || c.tries > 14) { c.ways.push(null); c.tries = 0; return false; } c.tries++; if (c.tries < 10 && c.taken.some((t) => Math.abs(Math.atan2(Math.sin(t - h.a), Math.cos(t - h.a))) < 0.4)) return false;
    const way = w.find(a, h); if (way && lengthOf(way) >= 14) { c.taken.push(h.a); c.ways.push(way); c.tries = 0; } return false;
  };
  const come = (c: Crossing, now: number, dt: number): boolean => {
    const t = (now - c.g.at) / 1000; let left = false, stir = 0;
    if (c.made < c.comers.length && (ahead -= Math.max(dt, 0.1)) <= 0) { ahead = AHEAD_S; const i = c.made++, q = c.comers[i]!, p = at(q.stop[0] * STEP_OUT.narrow, STEP_OUT.from); c.f[i] = createFigure(stage, { look: q.look, who: q.who, size: q.size, ...(q.load && q.load !== 'beam' && q.load !== 'litter' && q.load !== 'pack' ? { load: q.load } : {}), ...(q.soldier ? { soldier: true } : {}) }, { ...p, yaw: P.yaw }); c.f[i]!.there = 0; if (q.load === 'pack') { c.between = loadMesh('pack'); if (c.between) scene.add(c.between); } else if ((q.load === 'beam' || q.load === 'litter') && !c.between) { c.between = loadMesh(q.load); if (c.between) scene.add(c.between); } } else scatter(c);
    c.comers.forEach((q, i) => {
      const b = c.f[i]; if (!b) return; const mine = t - q.after; if (mine < 0) { left = true; return; } stir = Math.max(stir, clamp(1 - Math.abs(mine - 0.3) / 1.3));
      const go = c.g.leaves[q.party]! + q.lag / q.pace, way = c.ways[q.party], a = at(q.stop[0] * STEP_OUT.narrow, STEP_OUT.from), z = at(q.stop[0], q.stop[1]), L = Math.hypot(z.x - a.x, z.z - a.z), m = mine * q.pace * STEP_OUT.pace;
      if (m < L) { b.to(a.x + ((z.x - a.x) * m) / L, a.z + ((z.z - a.z) * m) / L, Math.atan2(z.x - a.x, z.z - a.z), q.pace * STEP_OUT.pace, dt); b.there = clamp((m - 0.35) / 0.55); left = true; }
      else if (t < go || !way) {
        // A look round: at the light they have come out of, at the camp, at each other.
        const since = mine - L / (q.pace * STEP_OUT.pace), whim = (q.who % 100) / 100, to = q.soldier || q.load === 'litter' || q.load === 'cart' || q.load === 'beam' ? P.yaw : since < 1.6 + whim * 2 ? P.yaw + (whim - 0.5) * 2.4 : whim < 0.3 ? P.yaw + Math.PI * (whim < 0.15 ? 1 : -1) * 0.9 : P.yaw + 0.5 + (whim - 0.5) * 1.6;
        b.to(z.x, z.z, to, 0, dt); b.there = way !== null ? 1 : clamp(b.there - dt / 1.2); b.busy(q.soldier || q.load === 'cart' || q.load === 'litter' || q.load === 'beam' || q.load === 'pack' ? null : since > 1.2 + whim * 2 && since < 5.5 + whim * 2 ? (whim < 0.45 ? 'talk' : 'watch') : null); if (q.look === 'folk_sergeant' && t > go - 2.2 && t - dt <= go - 2.2) b.shout(); if (way !== null || b.there > 0) left = true;
      } else {
        const s = (t - go) * q.pace, all = lengthOf(way), aside = q.aside * clamp(s / 3) * clamp((all - s) / 4 + 0.25); b.busy(null); walked(way, s, aside, spot);
        // From where he has stood onto the way, within a few steps.
        const k = clamp(s / 2.5), e = k * k * (3 - 2 * k); b.to(z.x + (spot.x - z.x) * e, z.z + (spot.z - z.z) * e, spot.yaw, s < all ? q.pace : 0, dt); const end = q.soldier ? 9 : 1.6; if (s > all - end) b.there = clamp((all - s) / end); if (s < all) left = true;
      }
      b.update(dt);
    });
    if (c.between) { const i = c.comers.findIndex((q) => q.load === 'beam' || q.load === 'litter' || q.load === 'pack'), q = c.comers[i], a = c.f[i], b = c.f[i + 1]; if (q?.load === 'pack' && a) { c.between.position.set(a.x, a.y + a.height * (q.look === 'front_ox' ? 0.86 : 0.7), a.z); c.between.rotation.set(0, bearing(a), 0); c.between.visible = a.there > 0.6; } else if (a && b) { join(c.between, a, b, q?.load === 'litter' ? 0.46 : 0.82); c.between.visible = a.there > 0.6 && b.there > 0.3; } }
    portalStir.value += (stir - portalStir.value) * Math.min(1, dt * 5); return left;
  };
  const turns = new WeakMap<Figure, { x: number; z: number; yaw: number }>();
  /** Which way a beast is going: by its last steps. */
  const bearing = (f: Figure): number => { let q = turns.get(f); if (!q) turns.set(f, (q = { x: f.x, z: f.z, yaw: P.yaw })); const dx = f.x - q.x, dz = f.z - q.z; if (dx * dx + dz * dz > 0.02) { const want = Math.atan2(dx, dz); q.yaw += Math.atan2(Math.sin(want - q.yaw), Math.cos(want - q.yaw)) * 0.5; q.x = f.x; q.z = f.z; } return q.yaw; };

  const clear = (): void => { for (const s of stayers.values()) drop(s); stayers.clear(); held.clear(); if (coming) { drop(coming); coming = null; } portalStir.value = 0; };
  return {
    update(dt, now_) {
      const me = state.me, real = Math.min(1.5, (now_ - was) / 1000); was = now_; if (!me || state.zone !== 'continent') { if (stayers.size || coming) clear(); return; }
      const far = Math.hypot(me.x - P.x - 20, me.z - P.z - 10); if (far > GONE_M) { if (stayers.size || coming) clear(); next = MADE_AFTER_S; return; } if (far > NEAR_M && !stayers.size) return;
      stage.frame++; stage.frameS += (Math.min(0.2, dt) - stage.frameS) * 0.05; stage.eye.x = me.x; stage.eye.z = me.z; clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); stage.frustum.setFromProjectionMatrix(clip); dt = Math.min(dt, 0.25);
      if ((look -= real) <= 0) { look = 1; see(); thin(); }
      if (plan && (next -= real) <= 0) { next = FILL_S * (stayers.size < 6 ? 0.35 : 1); const q = wanted.find((o) => !stayers.has(o.key) && !held.has(o.key)); if (q) settle(q); }
      const other = askedFor(); if (other !== asked || (asked && Math.abs(wallNow() - clock) > 5000)) { asked = other; moved = 0; last = -1; } clock = wallNow();
      if (asked && !moved && plan) { let k = Math.floor(wallNow() / EVERY_MS) + 1; while (comingKind(k) !== asked) k++; moved = comesAt(k) - wallNow() - READY_MS - 3000; }
      const now = wallNow() + moved, c = comingNow(now);
      if (!coming && plan) { const soon = comingGroup(Math.floor(c.next / EVERY_MS)); if (soon.at - now < READY_MS && soon.n !== last) { coming = begin(soon.n); last = soon.n; } }
      if (coming && !come(coming, now, dt) && now > coming.g.at + 4000) { drop(coming); coming = null; portalStir.value = 0; } else if (coming && (now > coming.g.at + GONE_MS * 1.6 || /* Somebody has set the clock. */ now < coming.g.at - READY_MS * 2)) { drop(coming); coming = null; }
      // Whoever has come through himself waves on those who come now.
      const usher = stayers.get('usher'); if (usher) { const g = coming?.g, t = g ? (now - g.at) / 1000 : -1; usher.f[0]!.busy(g && t > g.leaves[0]! - 4.5 && t < g.leaves.at(-1)! + 2 ? 'beckon' : t > 0 && g && t < g.leaves[0]! ? 'talk' : null); }
      for (const s of stayers.values()) live(s, dt);
    },
    dispose() { clear(); },
  };
}
