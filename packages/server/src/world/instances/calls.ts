import { ENEMY_ABILITIES, trueDx } from '@frontier/shared';
import { livingPlayer } from '../../sim/combat/rules.ts';
import { addThreatTo } from '../../sim/combat/threat.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { PackRun } from './foes.ts';
import type { DungeonLife } from './life.ts';
import { livingOf } from './rounds.ts';
import { forceCast } from './script.ts';

/** Those who call for help, and those who come. A call is a cast like any other: one sees who calls, and whoever breaks it off fights one pack instead of two. */
export interface Calling { run: PackRun; by: number; playerId: number; /** When he begins; after that, when he is done. */ at: number; casting: boolean }
/** Too busy for so long: he has forgotten. */
const FORGETS_MS = 12_000;
/** Below this they answer no call. */
const HEARS = 0.5;
/** Beyond the way there they follow somebody so far before they let him go. */
const FOLLOWS_M = 25;

export function startCall(life: DungeonLife, run: PackRun, playerId: number): void {
  const c = run.def.calls; if (!c || run.called) return;
  run.called = true;
  const who = livingOf(life.zone, run).find((e) => (run.places.get(e.id) ?? 0) === (c.by ?? 0));
  if (who) life.calling.push({ run, by: who.id, playerId, at: life.zone.now + (c.afterMs ?? 0), casting: false });
}
export function runCalls(life: DungeonLife): void {
  if (life.calling.length === 0) return;
  const { zone } = life; life.calling = life.calling.filter((c) => {
    const e = zone.enemies.get(c.by), def = c.run.def.calls!, abil = ENEMY_ABILITIES[def.abil]!;
    if (!e || e.state === 'dead' || e.state === 'evade') return false;
    if (!c.casting) {
      if (zone.now < c.at || e.casting || e.mods.stunned || zone.now < e.lockedUntil || e.ai.state === 'alert') return zone.now < c.at + FORGETS_MS;
      const ms = abil.castMs * (abil.interruptible ? life.castScale(e) : 1);
      forceCast(life, e, abil, ms); c.casting = true; c.at = zone.now + ms; return true;
    }
    if (e.casting?.def.id === def.abil) return true;
    if (zone.now >= c.at) for (const id of def.packs) come(life, id, c.playerId);
    return false;
  });
}
/** They run to him, however far it is. `anyhow`: whether or not they hear anything. */
export function come(life: DungeonLife, id: string, playerId: number, anyhow = false): void {
  const { zone } = life, run = life.packs.get(id), all = run ? livingOf(zone, run) : [], p = livingPlayer(zone, playerId); if (!run || !p || all.length === 0 || (!anyhow && (run.heed.asleep || run.heed.hear < HEARS))) return;
  run.come = true; for (const e of all) e.far = Math.max(e.far, Math.hypot(trueDx(e.home.x, p.move.x), p.move.z - e.home.z) + FOLLOWS_M);
  addThreatTo(zone, all[0]!, playerId, 1);
}
export function rousePacks(life: DungeonLife, ids: readonly string[]): void {
  for (const id of ids) {
    const lord = life.bosses.get(id), e = lord ? (lord.state === 'up' && lord.entity !== null ? life.zone.enemies.get(lord.entity) : undefined) : life.packs.get(id) && livingOf(life.zone, life.packs.get(id)!)[0]; if (!e) continue;
    let best: PlayerEntity | null = null, near = Infinity; for (const p of life.zone.players.values()) { const d = Math.hypot(trueDx(e.move.x, p.move.x), p.move.z - e.move.z); if (p.state !== 'dead' && d < near) { best = p; near = d; } }
    if (best) { if (lord) addThreatTo(life.zone, e, best.id, 1); else come(life, id, best.id, true); }
  }
}
