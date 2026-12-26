import { ENEMIES, isDoing, type ClassId, type EnemyId, type MobAffix, type School } from '@frontier/shared';
import type { CharacterAction } from '../contracts.ts';
import { mountUp } from '../render/characters/mounted.ts';
import { CLASSIC } from '../render/characters/outfits/dress.ts';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';
import { LIGHTS, type LightId } from '../render/materials/lightSet.ts';
import { setLight } from '../render/materials/look.ts';

/** Deterministic pose driver: builds a unit and plays a named animation up to time `t`. */

export const PLAYER_UNITS = ['warrior', 'mage', 'ranger'];
export function scaleOf(unit: string): number { return ENEMIES[unit as EnemyId]?.scale ?? 1; }

/** `warrior@mount_wyvern` sits on one, `warrior+mainhand/greatsword_plain/steel` holds something else; `drake!b04030!0.6!1.4` is tinted and scaled. */
export function spawnUnit(unit: string, seed = 1): FrontierCharacter {
  const [who, on] = unit.split('@') as [string, string | undefined];
  if (on) return mountUp(spawnUnit(who, seed), who.split('+')[0]!, spawnUnit(on, seed));
  if (unit.includes('+')) { const [def, ...worn] = unit.split('+') as [ClassId, ...string[]]; return createCharacter({ kind: 'player', def, seed, scale: 1, level: 1, gear: { ...CLASSIC[def], ...Object.fromEntries(worn.map((g) => [g.split('/')[0]!, g])) } }); }
  if (unit.includes('!')) { const [def, hex, k, scale] = unit.split('!') as [string, string, string?, string?]; return createCharacter({ kind: 'enemy', def, seed, scale: Number(scale ?? 1), level: 1, tint: [`#${hex}`, Number(k ?? 0.5)] }); }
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
/**
 * In the air: ground speed, climb, turning (rad/s). `takeoff` and `land` go from one to the other at
 * their own pace and move the body up and down with them.
 */
const FLIGHT: Record<string, readonly [speed: number, vy: number, spin: number]> = { hover: [0, 0, 0], fly: [16, 0, 0], cruise: [9, 0, 0], climb: [8, 6, 0], dive: [22, -12, 0], bankL: [16, 0, 0.9], bankR: [16, 0, -0.9], sink: [2, -3, 0] };
const smooth = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Flies it for `t` seconds; true if `anim` was a way of flying. */
export function flyFor(v: { object: { position: { y: number }; rotation: { y: number } }; update(dt: number, m: Motion): void }, anim: string, t: number): boolean {
  const m: Motion = { speed: 0, moveAngle: 0, grounded: false, vy: 0, flying: true }, f = FLIGHT[anim];
  const run = (sec: number, each?: (time: number) => void): void => { let time = 0; while (time < sec - 1e-6) { const dt = Math.min(STEP, sec - time); time += dt; each?.(time); v.update(dt, m); } };
  if (f) { [m.speed, m.vy] = f; const y0 = v.object.rotation.y; run(3 + t, () => { v.object.rotation.y += f[2] * STEP; }); v.object.rotation.y = y0; return true; }
  if (anim === 'takeoff') {
    m.flying = false; m.grounded = true; run(1); m.flying = true; m.grounded = false;
    run(t, (s) => { m.vy = 4.5 * smooth(s / 0.35) * (1 - smooth((s - 1.6) / 1)); m.speed = 9 * smooth((s - 0.7) / 1.5); v.object.position.y += m.vy * STEP; });
    return true;
  }
  if (anim === 'land') {
    run(2.5, () => { m.speed = 3; m.vy = -2; });
    v.object.position.y = 4;
    run(t, () => { m.vy = m.flying ? -3.2 : 0; m.speed = m.flying ? 2.5 : 0; v.object.position.y = Math.max(0, v.object.position.y + m.vy * STEP); if (v.object.position.y === 0) { m.flying = false; m.grounded = true; } });
    return true;
  }
  return false;
}
export interface Motion { speed: number; moveAngle: number; grounded: boolean; vy: number; flying?: boolean; swim?: number }
/** In the water: [1 on it, 2 under it, speed, which way, climb]. With `fight` in front: with something in the hands to do. */
const WATER: Record<string, readonly [swim: number, speed: number, angle: number, vy: number]> = { float: [1, 0, 0, 0], swim: [1, 3.6, 0, 0], swimL: [1, 3.6, Math.PI / 2, 0], swimback: [1, 3.6, Math.PI, 0], hang: [2, 0, 0, 0], glide: [2, 3.6, 0, 0], plunge: [2, 1.2, 0, -3.4], rise: [2, 0.4, 0, 3.6], slant: [2, 2.6, 0, -2.5] };

export function simulate(v: FrontierCharacter, unit: string, anim: string, t: number, dur?: number): void {
  const m: Motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
  const run = (sec: number, each?: (time: number) => void) => {
    let time = 0;
    while (time < sec - 1e-6) { const dt = Math.min(STEP, sec - time); time += dt; each?.(time); v.update(dt, m); }
  };
  const [name, arg, magic] = anim.split(':') as [string, string | undefined, School | undefined];
  v.setCombat(name !== 'idle' && !(name in FLIGHT) && name !== 'takeoff' && name !== 'land');
  if (flyFor(v, name, t)) return;
  const wet = WATER[name] ?? (name === 'fight' ? WATER[arg ?? 'float'] : undefined);
  if (wet) { [m.swim, m.speed, m.moveAngle, m.vy] = wet; v.setCombat(name === 'fight'); run(2.5 + (magic ? 0 : t)); if (magic) { v.play(magic as unknown as CharacterAction, dur); run(t); } return; }
  if (name === 'idle') { run(0.6 + t); return; }
  // Busy with something, as while nobody disturbs it: do:graze, do:sit.
  if (name === 'do') { v.setCombat(false); run(0.3); v.setDoing(isDoing(arg) ? arg : null); run(1 + t); return; }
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

/** `&light=sober|grim|painterly|off` in any view: another light on the same page. */
export function litBy(s: URLSearchParams): void {
  const v = s.get('light'); if (v === null) return;
  // `&with=sun:1.7,ffdda8,0.7,0.86,0.12;bounce:1.6`: other numbers for this set, to try them against each other. A colour is six letters and digits.
  const own = { ...SETS[v as LightId] }; for (const part of (s.get('with') ?? '').split(';')) { const [k, n] = part.split(':'); if (!k || !n) continue; const q = n.split(',').map((x) => (/^[0-9a-f]{6}$/.test(x) ? `#${x}` : Number(x))); Object.assign(own, { [k]: q.length > 1 ? q : q[0] }); }
  setLight(null); if (!(v in LIGHTS)) return;
  Object.assign(LIGHTS[v as LightId], own); setLight(v as LightId);
}
const SETS = Object.fromEntries(Object.entries(LIGHTS).map(([k, o]) => [k, { ...o }])) as Record<LightId, (typeof LIGHTS)[LightId]>;
