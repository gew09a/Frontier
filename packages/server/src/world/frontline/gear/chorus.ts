import { THINGS, WORLD_ABILITIES, type AbilityDef, type ThingId } from '@frontier/shared';
import { CHORUS, barOf, speak, voicesText } from '@frontier/shared/frontline';
import { stopCasting } from '../../../sim/combat/stopCasting.ts';
import { emitFire } from '../../../sim/combat/effects.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';

/**
 * The spell of many voices (shared/src/frontline/gear/chorus.ts), wherever somebody opens a circle for it. What stands here is
 * the speaking itself: who is at it, how far it is, what is seen of it. Where a circle is, who of ours helps, whom the foes go
 * for and what falls down in the end is for whoever has opened it.
 */
export interface ChorusPlace {
  x: number; z: number; yaw: number;
  /** What the words go to, by entity id: a gate, a ward. Gone: there is nothing more to break, and the circle goes too. */ aim: number;
  /** Who of ours speaks along at this moment, by entity id. They only have to stand there; whoever is dead or gone is left out. */ helpers?(): readonly number[];
  /** It is done. `voices`: every player who has had a share in it, also whoever has fallen since. */ broken(voices: readonly PlayerEntity[]): void;
}
interface Chorus extends ChorusPlace {
  id: number; progress: number; voices: number; beatAt: number;
  /** Everybody who has spoken for a while, and the best health he had while he was at it. */ share: Map<PlayerEntity, { ms: number; hp: number }>;
  speaking: PlayerEntity[]; helping: readonly NpcEntity[];
}
const open = new WeakMap<Zone, Map<number, Chorus>>();
const all = (zone: Zone): Map<number, Chorus> => { let m = open.get(zone); if (!m) open.set(zone, m = new Map()); return m; };
const DEF: AbilityDef = (WORLD_ABILITIES as Readonly<Record<string, AbilityDef>>).use_speaking_circle!;
/** So long somebody has to have been at it to have had a share. */
const SHARE_MS = 3000;

/** Opens one; its number is what the others ask with. */
export function openChorus(zone: Zone, o: ChorusPlace): number {
  const def = THINGS['speaking_circle' as string as ThingId], e = createNpc(zone.nextId(), 'thing', def.name, null, o.x, o.z, o.yaw, zone.collision, { thing: def });
  addEntity(zone, e);
  all(zone).set(e.id, { ...o, id: e.id, progress: 0, voices: 0, beatAt: 0, share: new Map(), speaking: [], helping: [] });
  return e.id;
}
/** Before its time: the place has changed hands, nobody needs it any more. Nothing is broken, and nobody is told that it was. */
export function closeChorus(zone: Zone, id: number): void {
  const c = all(zone).get(id);
  if (!c) return;
  all(zone).delete(id);
  for (const p of c.speaking) if (p.casting?.using === id) stopCasting(zone, p, 'cancelled');
  for (const e of c.helping) e.cast = null;
  removeEntity(zone, id);
}
export const isChorus = (zone: Zone, e: NpcEntity): boolean => open.get(zone)?.has(e.id) === true;
/** Everybody who is speaking there now, players and helpers, by entity id: whom the foes should not leave alone. */
export function castersOf(zone: Zone, id: number): readonly number[] { const c = open.get(zone)?.get(id); return c ? [...c.speaking, ...c.helping].map((e) => e.id) : []; }
export const chorusProgress = (zone: Zone, id: number): number => open.get(zone)?.get(id)?.progress ?? 0;
export const chorusVerb = (zone: Zone, e: NpcEntity): string => voicesText(all(zone).get(e.id)?.voices ?? 0);

/** F. Whoever is walking has not begun. */
export function joinChorus(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): void {
  const c = all(zone).get(e.id);
  if (!c || p.casting || p.mods.stunned || p.state === 'dead') return;
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: DEF.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, DEF, e.id, at);
  c.share.set(p, { ms: c.share.get(p)?.ms ?? 0, hp: p.hp });
  if (c.voices + 1 + (c.helpers?.().length ?? 0) < CHORUS.least) p.outbox.push({ t: 'notice', kind: 'info', text: 'One voice alone does nothing. Somebody has to join in.' });
}
/** The bar of everybody who is at it, whenever somebody has come or gone. */
function showBars(zone: Zone, c: Chorus): void {
  const { start, end } = barOf(c.progress, c.voices, zone.now), cast = { abil: DEF.id, start: Math.round(start), end: Math.round(end), target: c.id, interruptible: true };
  for (const p of c.speaking) { p.cast = cast; emitAt(zone, { e: 'castStart', src: p.id, abil: DEF.id, target: c.id, start: cast.start, end: cast.end }, p.move.x, p.move.z); }
  for (const e of c.helping) e.cast = cast;
}

/** Every tick, after everybody has acted. */
export function runChorus(zone: Zone, dt: number): void {
  const m = open.get(zone);
  if (!m || m.size === 0) return;
  for (const c of [...m.values()]) {
    const aim = zone.entities.get(c.aim);
    if (!aim || aim.state === 'dead') { closeChorus(zone, c.id); continue; }
    const speaking: PlayerEntity[] = [];
    for (const p of zone.players.values()) {
      if (p.casting?.using !== c.id) continue;
      const s = c.share.get(p)!;
      s.hp = Math.max(s.hp, p.hp); s.ms += dt;
      if (s.hp - p.hp > p.stats.maxHp * CHORUS.loses) { stopCasting(zone, p, 'interrupted'); p.outbox.push({ t: 'notice', kind: 'error', text: 'They have beaten the word out of you.' }); continue; }
      speaking.push(p);
    }
    // Nobody of ours begins it for us: helpers fill in where somebody has begun, and stop when nobody is left.
    const helping = speaking.length > 0 ? (c.helpers?.() ?? []).flatMap((id) => { const e = zone.npcs.get(id); return e && e.state !== 'dead' ? [e] : []; }) : [], voices = speaking.length + helping.length;
    for (const e of c.helping) if (!helping.includes(e)) e.cast = null;
    const other = speaking.length !== c.speaking.length || speaking.some((p, i) => p !== c.speaking[i]) || helping.length !== c.helping.length;
    c.speaking = speaking; c.helping = helping; c.voices = voices;
    c.progress = speak(c.progress, voices, dt);
    if (other) showBars(zone, c);
    if (voices >= CHORUS.least && zone.now >= c.beatAt) {
      c.beatAt = zone.now + CHORUS.beatMs;
      for (const e of [...speaking, ...helping]) emitFire(zone, e, 'chorus_word', c.aim, zone.now + CHORUS.flightMs);
    }
    if (c.progress < 1) continue;
    const shared = [...c.share].filter(([, s]) => s.ms >= SHARE_MS).map(([p]) => p);
    emitFire(zone, aim, 'chorus_last', null, zone.now);
    closeChorus(zone, c.id);
    c.broken(shared);
  }
}
