import { isPhase, trueDx } from '@frontier/shared';
import { removeAuras } from '../../sim/combat/auras.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { wearing } from './fixtures.ts';
import type { DungeonLife } from './life.ts';
import { isCalm } from './pulse.ts';
import { livingOf } from './rounds.ts';
import { happen } from './script.ts';

/**
 * Being taken for somebody else. Whoever wears what is somebody else's is noticed by nobody (life.hidden) for as long as he does nothing that one would not
 * do: he does not jump, cast or fight, and he stands still when everybody does. Then it is over, but not at once: they need a moment to understand it.
 */
const JUMPS_M = 0.35, /** So long he may still be walking when a stroke falls. */ LATE_MS = 1400, MOVES = 0.5;
const stoodSince = new WeakMap<PlayerEntity, number>();

export function runGuise(life: DungeonLife): void {
  const { zone, def: { guise: g } } = life; if (!g) return;
  const still = isPhase(life.def, life.clocks, g.still, zone.now);
  for (const p of zone.players.values()) {
    const until = life.guised.get(p.id); if (wearing(p, g.aura)) {
      if (until === undefined || until < Infinity) { life.guised.set(p.id, Infinity); life.version++; }
      life.hidden.add(p.id);
      if (!still) stoodSince.delete(p); else if (!stoodSince.has(p)) stoodSince.set(p, zone.now);
      const m = p.move, jumps = !m.grounded && m.y - zone.collision.height(m.x, m.z) > JUMPS_M, casts = p.casting !== null && p.casting.def.id !== 'use_fixture', walks = still && p.spd > MOVES && zone.now - (stoodSince.get(p) ?? zone.now) > LATE_MS;
      if (p.state !== 'dead' && !p.self.combat && !jumps && !casts && !walks) continue;
      removeAuras(zone, p, (a) => a.def.id === g.aura);
    }
    // However he has lost it.
    if (until === Infinity) { life.guised.set(p.id, zone.now + g.graceMs); if (p.state !== 'dead') p.outbox.push({ t: 'notice', text: g.off, kind: 'info' }); happen(life, 'guise:off'); continue; }
    if (until !== undefined && (zone.now >= until || p.self.combat)) { life.guised.delete(p.id); life.hidden.delete(p.id); life.version++; }
  }
}
/** He goes, and what is somebody else's stays here. */
export function undress(life: DungeonLife, p: PlayerEntity): void { const g = life.def.guise; if (!g) return; removeAuras(life.zone, p, (a) => a.def.id === g.aura); life.guised.delete(p.id); }

const near = new WeakMap<DungeonLife, Set<string>>();
/** Four times a second: who stands beside whom. */
export function runBesides(life: DungeonLife): void {
  const { zone, def } = life; if (!def.besides?.length || zone.tick % 5 !== 3) return;
  let was = near.get(life); if (!was) near.set(life, was = new Set());
  for (const run of life.packs.values()) run.room = false;
  for (const b of def.besides) {
    const run = life.packs.get(b.pack), all = run ? livingOf(zone, run) : [], e = all.at(-1); if (!run || !e || all.length < 2 || !all.every(isCalm)) continue;
    const now = !b.during || isPhase(def, life.clocks, b.during, zone.now);
    for (const p of zone.players.values()) {
      const key = `${b.id}:${p.id}`, d = Math.hypot(trueDx(e.move.x, p.move.x), p.move.z - e.move.z), here = p.state !== 'dead' && !p.self.combat && d < b.m && Math.abs(p.move.y - e.move.y) < 2 && (!b.wears || wearing(p, b.wears));
      if (here) run.room = true;
      if (here && now && !was.has(key)) { was.add(key); happen(life, `beside:${b.id}`); } else if (d > b.m + 4) was.delete(key);
    }
  }
}

// ── What stays ──
export const remembers = (p: PlayerEntity, mark: string): boolean => p.tales.done.includes(mark);
export function remember(p: PlayerEntity, mark: string): void { if (!remembers(p, mark)) p.tales = { ...p.tales, done: [...p.tales.done, mark] }; }
