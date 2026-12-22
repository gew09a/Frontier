import { ENEMIES, type EnemyId, type MobAffix, type School } from '@frontier/shared';
import type { CharacterAction } from '../contracts.ts';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';

/** Deterministic pose driver: builds a unit and plays a named animation up to time `t`. */

export const PLAYER_UNITS = ['warrior', 'mage', 'ranger'];
export function scaleOf(unit: string): number { return ENEMIES[unit as EnemyId]?.scale ?? 1; }

export function spawnUnit(unit: string, seed = 1): FrontierCharacter {
  const kind = PLAYER_UNITS.includes(unit) ? 'player' : unit in ENEMIES ? 'enemy' : 'npc';
  const v = createCharacter({ kind, def: unit, seed, scale: scaleOf(unit), level: 1 }), q = new URLSearchParams(globalThis.location?.search ?? '');
  if (kind === 'enemy' && q.has('affix')) v.setAffix?.(q.get('affix') as MobAffix, q.has('roused'));
  return v;
}

const SPEED: Record<string, [number, number]> = { walk: [1.8, 0], run: [6.4, 0], back: [4.5, Math.PI], strafeL: [5.5, Math.PI / 2], strafeR: [5.5, -Math.PI / 2], diag: [5.5, Math.PI / 4] };
const SCHOOL: Record<string, School> = { mage: 'fire', cultist: 'shadow', champion: 'shadow', commander: 'shadow', worldboss: 'fire', elder: 'holy' };
/** Matches the longest wind-up in the data so strips show the real rhythm. */
const CAST_SEC = 1.7, STEP = 1 / 120;

/**
 * anim: idle | ready | walk | run | roam | chase (the speeds in the enemy's data) | back | strafeL | strafeR | jump | stun | hit | death | dead
 *     | cast:<kind>[:<school>] | castthen:<kind> | <CharacterAction> | <action>2 (second variant)
 * For actions `t` is seconds from the call; `dur` overrides the duration in ms.
 */
export function simulate(v: FrontierCharacter, unit: string, anim: string, t: number, dur?: number): void {
  const m = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const run = (sec: number, each?: (time: number) => void) => {
    let time = 0;
    while (time < sec - 1e-6) { const dt = Math.min(STEP, sec - time); time += dt; each?.(time); v.update(dt, m); }
  };
  const [name, arg, magic] = anim.split(':') as [string, string | undefined, School | undefined];
  v.setCombat(name !== 'idle');
  if (name === 'idle') { run(0.6 + t); return; }
  if (name === 'dead') { v.setDead(true, true); v.update(0, m); return; }
  // The speeds this one really walks and hunts at.
  const own = ENEMIES[unit as EnemyId], loco: [number, number] | undefined = own && name === 'roam' ? [own.speed * 0.45, 0] : own && name === 'chase' ? [own.chaseSpeed, 0] : SPEED[name];
  if (loco) { m.speed = loco[0]; m.moveAngle = loco[1]; run(1.5 + t); return; }
  if (name.startsWith('run+')) { m.speed = 6.4; run(1.5); v.play(name.slice(4) as CharacterAction, dur); run(t); return; }
  run(1);
  if (name === 'ready') run(t);
  else if (name === 'stun') { v.setStunned(true); run(0.4 + t); }
  else if (name === 'death') { v.play('hit'); v.setDead(true); run(t); }
  else if (name === 'jump') {
    let y = 0, vy = 7.4;
    v.play('jump'); m.grounded = false;
    run(t, () => { if (y >= 0 && !m.grounded) { vy -= 22 * STEP; y += vy * STEP; m.vy = vy; if (y <= 0) { y = 0; m.grounded = true; } } });
    v.object.position.y = y;
  } else if (name === 'cast' || name === 'castthen') {
    const sec = (dur ?? CAST_SEC * 1000) / 1000, kind = arg ?? 'channel', cast = { school: magic ? magic : ['slam', 'swing', 'throw', 'shoot'].includes(kind) ? ('physical' as School) : kind === 'bless' ? ('holy' as School) : SCHOOL[unit] ?? ('physical' as School), kind };
    run(Math.min(t, sec), (time) => v.setCasting(cast, time / sec));
    if (t >= sec && name === 'castthen') {
      v.setCasting(null);
      v.play((kind === 'channel' ? 'throw' : kind) as CharacterAction);
      run(t - sec);
    }
  } else if (name.endsWith('2') && name !== 'attack2') { const a = name.slice(0, -1) as CharacterAction; v.play(a, dur); run(1.2); v.play(a, dur); run(t); }
  else { v.play(name as CharacterAction, dur); run(t); }
}
