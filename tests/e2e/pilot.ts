import {
  ABILITIES, DUNGEONS, ENEMY_ABILITIES, buildNav, cellAt, groundOf, insideShape, isDungeon, lineOfSightBlocked, navField, wayPoint,
  type ClassId, type CollisionWorld, type DungeonId, type GameEvent, type HazardPath, type NavField, type NavGrid,
} from '../../packages/shared/src/index.ts';
import { dungeonWorld } from '../../packages/shared/src/dungeons/check.ts';
import type { DebugEntity, GameDebug } from '../../packages/client/src/debug/types.ts';
import { escape, type Perils } from '../bots/evade.ts';
import { ROUTES } from '../bots/routes.ts';

/**
 * Plays a dungeon in the real client, from the door to the last boss: loaded into the page, it sees
 * what the client was told and acts through the same intents as a hand on the keys. No teleports,
 * no god mode. Started by play.mjs (`pilot:warrior`), progress in `window.__PILOT__`.
 */
export interface Leg { goal: string; seconds: number; low: number; deaths: number }
export interface Flight { goal: string; legs: Leg[]; deaths: number; done: boolean; note: string; stop(): void }
declare global { interface Window { __PILOT__?: Flight } }

type Tele = Extract<GameEvent, { e: 'tele' }>;
type Haz = Extract<GameEvent, { e: 'haz' }>;
const REACTION_MS = 300, MARGIN = 0.8;
/** First what is best. */
const BLOWS: Readonly<Record<ClassId, readonly string[]>> = {
  warrior: ['savage_strike', 'shield_slam', 'cleave'], mage: ['arcane_blast', 'firebolt'], ranger: ['poison_arrow', 'aimed_shot', 'quick_shot'],
};
const key = (code: string, ms = 90): void => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), ms); };

export function fly(d: GameDebug, o: { optional?: boolean } = {}): Flight {
  const id = d.zone as DungeonId;
  if (!isDungeon(id)) throw new Error('not in a dungeon');
  const def = DUNGEONS[id], ground = groundOf(id), melee = d.player!.classId === 'warrior', cls = d.player!.classId as ClassId;
  const goals = ROUTES[id].filter((g) => o.optional || !g.startsWith('?')).map((g) => g.replace('?', ''));
  const teles = new Map<number, Tele>(), hazards = new Map<number, Haz>();
  let seen = d.events.length ? d.events.at(-1)!.at : 0, world: CollisionWorld | null = null, nav: NavGrid | null = null, stamp = '', fields = new Map<number, NavField>();
  let at = 0, leg: Leg = { goal: goals[0]!, seconds: 0, low: 1, deaths: 0 }, legFrom = performance.now(), resting = false, dead = false, usedAt = 0, potionAt = -1e9, pressedAt = 0, reached = 0, jumpAt = 0;
  const flight: Flight = { goal: goals[0]!, legs: [], deaths: 0, done: false, note: '', stop() { clearInterval(timer); d.setMove(0, 0); } };
  window.__PILOT__ = flight;

  const listen = (): void => {
    for (const { at: t, ev } of d.events) {
      if (t <= seen) continue;
      seen = t;
      if (ev.e === 'tele') teles.set(ev.id, ev); else if (ev.e === 'teleStop') teles.delete(ev.id); else if (ev.e === 'haz') hazards.set(ev.id, ev); else if (ev.e === 'hazStop') hazards.delete(ev.id);
    }
    const now = d.serverNow;
    for (const [k, t] of teles) if (t.end < now - 50) teles.delete(k);
    for (const [k, h] of hazards) if (h.end < now) hazards.delete(k);
  };
  const ways = (): NavGrid => {
    const open = [...d.dungeon!.open].sort().join();
    if (!nav || open !== stamp) { stamp = open; world = dungeonWorld(def, new Set(d.dungeon!.open)); nav = buildNav(world, ground.inside, 0.55, true); fields = new Map(); }
    return nav;
  };
  const head = (dx: number, dz: number): void => { const l = Math.hypot(dx, dz) || 1; d.setMove(dx / l, dz / l); };
  /** True: there. */
  const toward = (x: number, z: number, near: number): boolean => {
    const p = d.player!, g = ways();
    if (Math.hypot(x - p.x, z - p.z) <= near) { d.setMove(0, 0); return true; }
    const cell = cellAt(g, x, z);
    let f = fields.get(cell);
    if (!f) { if (fields.size > 30) fields.clear(); fields.set(cell, f = navField(g, x, z, 600)); }
    // Not too far ahead: between two pictures one runs on.
    const w = wayPoint(f, p.x, p.z, 4) ?? { x, z };
    head(w.x - p.x, w.z - p.z);
    d.look(Math.atan2(w.x - p.x, w.z - p.z), 0.32);
    return false;
  };
  const threatens = (t: Tele, x: number, z: number): boolean => insideShape(t.shape, t.x, t.z, t.yaw, x, z, MARGIN);
  const dodge = (): boolean => {
    const p = d.player!, now = d.serverNow, g = d.dungeon!, room = ground.roomAt(p.x, p.z)?.id ?? '';
    const perils: Perils = {
      now, def, ground, height: world!.height, reactionMs: REACTION_MS, slips: () => false,
      hazards: [...hazards.values()].map((h): HazardPath & { id: number; def: Perils['hazards'][number]['def'] } => ({ ...h, def: def.hazards.find((q) => q.id === h.hazard)! })),
      floods: def.bosses.some((b) => g.bosses[b.id] === 'fight' && (b.arena ?? [b.room]).includes(room)) ? Object.entries(g.pools).flatMap(([pool, w]) => (w.alarm ? [{ pool, from: w.alarm[0], strikes: w.alarm[1] }] : [])) : [],
    };
    const e = escape(perils, p.x, p.z, true);
    if (e.jump && performance.now() - jumpAt > 500) { jumpAt = performance.now(); key('Space'); }
    if (e.to) { head(e.to.x - p.x, e.to.z - p.z); return true; }
    const active = [...teles.values()].filter((t) => now >= t.start + REACTION_MS);
    if (!active.some((t) => threatens(t, p.x, p.z))) return false;
    for (let r = 0.6; r < 12; r += 0.6) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (!ground.inside(x, z) || active.some((t) => threatens(t, x, z))) continue;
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
  const hostile = (): DebugEntity[] => d.entities.filter((e) => e.kind === 'enemy' && e.hostile && e.state !== 'dead' && e.hp > 0);
  const boss = (def1: string): boolean => def.bosses.some((b) => b.enemy === def1);

  const step = (): void => {
    const p = d.player;
    if (flight.done || !p || !d.ready || !d.dungeon) return;
    listen(); ways();
    if (p.state === 'dead') { if (!dead) { dead = true; flight.deaths++; leg.deaths++; setTimeout(() => { d.respawn(); }, 1500); setTimeout(() => { dead = false; }, 4000); } d.setMove(0, 0); return; }
    leg.low = Math.min(leg.low, p.hp / p.maxHp);
    const all = hostile(), foes = all.filter((e) => e.state === 'combat' && (e.target === p.id || e.distance < 16)), bossFight = foes.some((e) => boss(e.def));
    if (bossFight) foes.push(...all.filter((e) => e.def === 'chorister' && !foes.includes(e)));
    if (p.hp < p.maxHp * 0.42 && p.combat && performance.now() - potionAt > 31_000) { potionAt = performance.now(); key('Digit7'); }
    if (dodge()) { flight.note = 'dodging'; return; }
    if (foes.length > 0) {
      const e = foes.sort((x, y) => Number(boss(x.def)) - Number(boss(y.def)) || x.distance - y.distance)[0]!;
      const blocked = lineOfSightBlocked(world!, p.x, p.z, e.x, e.z), reach = melee ? 2.6 + (boss(e.def) ? 0.9 : 0) : 19;
      flight.note = `fighting ${e.def} ${Math.round((e.hp / e.maxHp) * 100)}%`;
      if ((blocked || e.distance > reach) && !d.cast) toward(e.x, e.z, melee ? 1.8 : 4); else { d.setMove(0, 0); d.look(Math.atan2(e.x - p.x, e.z - p.z), 0.3); }
      strike(e);
      resting = false;
      return;
    }
    const [kind, name] = flight.goal.split(':') as ['pack' | 'boss' | 'use', string], g = d.dungeon;
    const next = (): void => { leg.seconds = Math.round((performance.now() - legFrom) / 1000); flight.legs.push(leg); at++; reached = 0; if (at >= goals.length) { flight.done = true; flight.stop(); return; } flight.goal = goals[at]!; leg = { goal: flight.goal, seconds: 0, low: 1, deaths: 0 }; legFrom = performance.now(); };
    if (kind === 'boss' ? g.bosses[name] === 'down' : kind === 'use' && g.used.includes(name)) { next(); return; }
    const body = d.entities.find((e) => e.lootable && e.distance < 3.5);
    if (body) d.loot(body.id);
    const share = Math.min(p.hp / p.maxHp, melee ? 1 : 0.35 + p.resource / 120);
    if (share < 0.7) resting = true; else if (share > 0.95) resting = false;
    if (resting) { flight.note = 'resting'; d.setMove(0, 0); return; }
    flight.note = 'walking';
    if (kind === 'use') {
      const f = def.fixtures.find((q) => q.id === name)!, there = toward(f.x, f.z, 1.9), e = d.entities.find((q) => q.meta.fixture === name);
      if (there && e && performance.now() - usedAt > f.ms + 2500) { usedAt = performance.now(); d.interact(e.id); }
      return;
    }
    const spots = kind === 'boss' ? [def.bosses.find((b) => b.id === name)!] : [def.packs.find((q) => q.id === name)!, ...(def.packs.find((q) => q.id === name)!.path ?? []).map(([x, z]) => ({ x, z }))];
    const members = new Set(kind === 'boss' ? [def.bosses.find((b) => b.id === name)!.enemy as string] : def.packs.find((q) => q.id === name)!.members.map((m) => m.enemy as string));
    const spot = spots[Math.min(reached, spots.length - 1)]!, prey = all.filter((e) => members.has(e.def) && spots.some((q) => Math.hypot(e.x - q.x, e.z - q.z) < 9)).sort((a, b) => a.distance - b.distance)[0];
    if (prey) {
      const sight = !lineOfSightBlocked(world!, p.x, p.z, prey.x, prey.z);
      if (toward(prey.x, prey.z, sight ? (melee ? 2.4 : 19) : 0.8) && sight) strike(prey);
      return;
    }
    if (toward(spot.x, spot.z, 5) && kind === 'pack' && ++reached >= spots.length) next();
  };
  const timer = setInterval(() => { try { step(); } catch (err) { flight.note = String(err); } }, 80);
  return flight;
}
