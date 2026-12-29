import { ABILITIES, PLAYER_RADIUS, insideShape, resolveAbility, trueDx, type Ability, type GameEvent } from '@frontier/shared';
import { isClear } from '../../packages/server/src/sim/ai/steering.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import type { Arena, SimPlayer } from './arena.ts';

/** Simple, competent play. Deliberately human: things are seen, thought about, then answered. */
export interface Skill {
  /** Step out of telegraphs. */
  dodge: boolean;
  /** Interrupt interruptible casts when the class can. */
  interrupt: boolean;
  reactionMs: number;
  /** Nobody is equally quick every time: up to so much later, for each warning anew. */
  waverMs?: number;
  /** This one catches them all the same: the same answer every time for the same warning. */
  misses?(what: string): boolean;
  /** Somebody else sees to it that he gets out of the way (nimble.ts): here he only takes care not to walk into anything. */
  led?: boolean;
}
/** How long it takes them to answer this one. */
export const answers = (skill: Skill, n: number): number => skill.reactionMs + (skill.waverMs ?? 0) * (((n * 7919) % 97) / 96);
/** They have noticed that somebody is speaking who can be stopped, and mean to do it. */
const hears = (a: Arena, e: EnemyEntity, skill: Skill): boolean => skill.interrupt && !!e.casting?.def.interruptible && a.now - e.casting.start >= answers(skill, e.casting.start) && !skill.misses?.(`hush${e.casting.start}`);
export const GOOD: Skill = { dodge: true, interrupt: true, reactionMs: 350 };
export const CARELESS: Skill = { dodge: false, interrupt: false, reactionMs: 350 };

type Tele = Extract<GameEvent, { e: 'tele' }>;
const MARGIN = 0.7;

function dangers(a: Arena, skill: Skill): Tele[] {
  const gone = new Set(a.events('teleStop').map((t) => t.id));
  return a.events('tele').filter((t) => t.end > a.now - 50 && a.now >= t.start + answers(skill, t.id) && !gone.has(t.id) && !skill.misses?.(`tele${t.id}`));
}
const threatens = (t: Tele, x: number, z: number): boolean => insideShape(t.shape, t.x, t.z, t.yaw, x, z, MARGIN);

/** Nothing in the way there, and no wall behind which one would be safe if one could get there. */
function free(a: Arena, x: number, z: number, tx: number, tz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.5));
  for (let i = 1; i <= n; i++) if (!isClear(a.zone.collision, x + ((tx - x) * i) / n, z + ((tz - z) * i) / n, PLAYER_RADIUS)) return false;
  return true;
}

/** Walk to the nearest safe spot. Returns true while busy surviving. */
export function dodge(a: Arena, s: SimPlayer, skill: Skill): boolean {
  if (!skill.dodge || skill.led) return false;
  const active = dangers(a, skill);
  const { x, z } = s.p.move;
  if (!active.some((t) => threatens(t, x, z))) return false;
  let other: { x: number; z: number } | null = null;
  for (let d = 0.6; d < 12; d += 0.6) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const tx = x + Math.sin(angle) * d, tz = z + Math.cos(angle) * d;
      if (active.some((t) => threatens(t, tx, tz))) continue;
      if (free(a, x, z, tx, tz)) { s.walkTo(tx, tz); return true; }
      other ??= { x: tx, z: tz };
    }
  }
  if (other) s.walkTo(other.x, other.z);
  return other !== null;
}

/** In the second world what is in the hands brings its own two attacks, and they lie where these were. In the first one everybody has what is asked for, or nothing does. */
export function inHand(s: SimPlayer, abil: string): string {
  const { known } = s.p.build;
  return known[abil] ? abil : Object.keys(known).find((id) => known[id] && ABILITIES[id]?.standsFor === abil) ?? abil;
}
/** Somebody who presses the key and not the name: whatever lies there now. */
export function byKeys(s: SimPlayer): void { const press = s.cast.bind(s); s.cast = (abil, target) => press(inHand(s, abil), target); }

/** An ability as this player has it, or null while they do not. */
export function mine(s: SimPlayer, asked: string): Ability | null {
  const abil = inHand(s, asked);
  const def = ABILITIES[abil]!;
  if (!s.p.build.known[abil] && (def.talent || s.p.skills !== null || s.p.level < def.levelReq)) return null;
  return resolveAbility(abil, s.p.build);
}
export function ready(a: Arena, s: SimPlayer, asked: string): boolean {
  const abil = inHand(s, asked);
  const def = mine(s, abil);
  return def !== null && !(s.p.casting?.def.id === abil && def.cooldownMs > 0) && (s.p.self.cds[abil] ?? 0) <= a.now + 350 && s.p.self.res >= def.cost;
}
/** Press once per opening: when nothing is queued and the GCD or cast is nearly over. */
export const open = (a: Arena, s: SimPlayer): boolean => !s.p.queued && Math.max(s.p.self.gcdEnd, s.p.casting?.end ?? 0) <= a.now + 300;
export const gap = (s: SimPlayer, e: EnemyEntity): number => Math.hypot(trueDx(s.p.move.x, e.move.x), e.move.z - s.p.move.z) - e.radius;

/** Backing away works only while the enemy is still inside its leash. */
const ROOM_M = 17;
const fromHome = (s: SimPlayer, e: EnemyEntity): number => Math.hypot(trueDx(e.home.x, s.p.move.x), s.p.move.z - e.home.z);

function backOff(s: SimPlayer, e: EnemyEntity): void {
  const dx = trueDx(e.move.x, s.p.move.x), dz = s.p.move.z - e.move.z, d = Math.hypot(dx, dz) || 1;
  s.walkTo(s.p.move.x + (dx / d) * 4, s.p.move.z + (dz / d) * 4);
}

/** Bosses wander while everyone dodges: keep up, but never across a warning. */
const COMFORT_M = 19;
export function closeIn(a: Arena, s: SimPlayer, e: EnemyEntity, skill: Skill): boolean {
  if (s.p.casting || gap(s, e) < COMFORT_M) return false;
  const d = Math.hypot(trueDx(s.p.move.x, e.move.x), e.move.z - s.p.move.z) || 1;
  const x = s.p.move.x + ((e.move.x - s.p.move.x) / d) * 2, z = s.p.move.z + ((e.move.z - s.p.move.z) / d) * 2;
  if (skill.dodge && dangers(a, skill).some((t) => threatens(t, x, z))) return false;
  s.walkTo(e.move.x, e.move.z);
  return true;
}

export interface Role {
  /** Melee holds this distance, ranged stays at least this far when free to move. */
  target: () => EnemyEntity | null;
  /** Group play: who the healer watches over. */
  friends?: () => SimPlayer[];
  tank?: boolean;
}

/** What each of them stops a cast with. */
export const INTERRUPT = { warrior: 'shield_bash', mage: 'hush', ranger: 'rattling_shot' } as const;
/**
 * A finger on somebody's lips. It is off the global cooldown, but nobody whispers one spell and speaks another: what is
 * under way is finished if there is time for it, and dropped if there is not. True while busy with it.
 */
function silence(a: Arena, s: SimPlayer, e: EnemyEntity, skill: Skill, abil: string): boolean {
  const c = e.casting, own = s.p.casting;
  if (!c || !hears(a, e, skill) || !ready(a, s, abil) || gap(s, e) > ABILITIES[abil]!.range) return false;
  if (!own) { s.cast(abil, e.id); return true; }
  if (own.end > c.end - 400) s.do({ t: 'stopCast' });
  return true;
}

export function playWarrior(a: Arena, s: SimPlayer, role: Role, skill: Skill): void {
  const e = role.target();
  if (s.p.state === 'dead' || !e) { s.halt(); return; }
  s.face(e.id);
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  if (!dodge(a, s, skill)) {
    // Do not walk back into a warning that is still on the ground.
    const blocked = skill.dodge && dangers(a, skill).some((t) => threatens(t, e.move.x, e.move.z) || threatens(t, s.p.move.x + (e.move.x - s.p.move.x) * 0.4, s.p.move.z + (e.move.z - s.p.move.z) * 0.4));
    if (gap(s, e) > 2.4 && !blocked) s.walkTo(e.move.x, e.move.z); else s.halt();
  }
  if (hears(a, e, skill) && gap(s, e) < 3.5 && ready(a, s, 'shield_bash')) { s.cast('shield_bash', e.id); return; }
  // Guarding is a posture one takes, not something the first two blows do by themselves.
  if (role.tank && ready(a, s, 'defensive_stance') && !s.p.queued && !s.p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); return; }
  if (role.tank && e.target !== null && e.target !== s.p.id && ready(a, s, 'taunt') && a.now % 500 === 0) s.cast('taunt', e.id);
  if (!open(a, s) || gap(s, e) > 3.5) return;
  if (ready(a, s, 'savage_strike')) s.cast('savage_strike', e.id);
  else if (ready(a, s, 'shield_slam')) s.cast('shield_slam', e.id);
  else if (ready(a, s, 'cleave')) s.cast('cleave');
}

export function playMage(a: Arena, s: SimPlayer, role: Role, skill: Skill): void {
  const e = role.target();
  if (s.p.state === 'dead') { s.halt(); return; }
  if (dodge(a, s, skill)) return;
  s.halt();
  const hurt = role.friends?.().filter((f) => f.p.state !== 'dead' && f.p.hp < f.p.stats.maxHp * 0.6).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0];
  if (!e) return;
  s.face(e.id);
  if (silence(a, s, e, skill, 'hush')) return;
  if (closeIn(a, s, e, skill)) return;
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  // Slowed enemy at arm's length: walk out of its reach, using instants on the way.
  if (!hurt && e.target === s.p.id && !s.p.casting && gap(s, e) < 8 && fromHome(s, e) < ROOM_M && e.activeAuras.some((x) => x.def.id === 'frost_nova' && x.end > a.now + 800)) {
    backOff(s, e);
    if (open(a, s) && ready(a, s, 'arcane_blast')) s.cast('arcane_blast', e.id);
    return;
  }
  if (!open(a, s)) return;
  if (hurt && ready(a, s, 'arcane_mend')) s.cast('arcane_mend', hurt.p.id);
  // A healer with friends keeps enough mana for two heals.
  else if (role.friends && mine(s, 'arcane_mend') && s.p.self.res < 2 * ABILITIES.arcane_mend!.cost + 11) return;
  else if (gap(s, e) < 5 && e.target === s.p.id && ready(a, s, 'frost_nova')) s.cast('frost_nova');
  else if (ready(a, s, 'arcane_blast')) s.cast('arcane_blast', e.id);
  // Two seconds of standing still: only for something that is not already biting.
  else if (ready(a, s, 'meteor') && (e.target !== s.p.id || gap(s, e) > 9)) s.cast('meteor', e.id);
  else if (ready(a, s, 'firebolt')) s.cast('firebolt', e.id);
}

export function playRanger(a: Arena, s: SimPlayer, role: Role, skill: Skill): void {
  const e = role.target();
  if (s.p.state === 'dead' || !e) { s.halt(); return; }
  s.face(e.id);
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  if (dodge(a, s, skill)) { if (open(a, s)) s.cast('quick_shot', e.id); return; }
  if (silence(a, s, e, skill, 'rattling_shot')) return;
  if (closeIn(a, s, e, skill)) return;
  s.halt();
  if (gap(s, e) < 3 && e.target === s.p.id && ready(a, s, 'disengage') && !s.p.casting && fromHome(s, e) < ROOM_M - 5) { s.cast('disengage', null); return; }
  if (!open(a, s)) return;
  if (ready(a, s, 'poison_arrow')) s.cast('poison_arrow', e.id);
  else if (ready(a, s, 'aimed_shot')) s.cast('aimed_shot', e.id);
  else s.cast('quick_shot', e.id);
}

export const PLAY = { warrior: playWarrior, mage: playMage, ranger: playRanger } as const;
